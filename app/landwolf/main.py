"""Same-origin FastAPI application. Every property and analysis route requires a session."""

import asyncio
import contextlib
import logging
import time
import uuid
from collections.abc import AsyncIterator, Iterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Annotated, Any
from urllib.parse import urlsplit

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import delete, func, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from landwolf import (
    admin,
    auth,
    billing,
    commercial,
    crm,
    customer_portal,
    factory_bridge,
    feedback,
    feedback_export,
    finance,
    hunt,
    lupuspec,
    public_pages,
    recovery,
    research_workspace,
    studio,
    trials,
)
from landwolf.analysis import analyze
from landwolf.catalog import Catalog, current_sale_conditions
from landwolf.config import Settings
from landwolf.db import (
    SCHEMA_VERSION,
    Account,
    Hunt,
    HuntEvent,
    Listing,
    LoginSession,
    ResearchCase,
    SchemaVersion,
    SourceState,
    database,
    initialize,
)
from landwolf.framework import capabilities
from landwolf.locations import source_location
from landwolf.research import (
    RESEARCH_SOURCES,
    ResearchBusy,
    ResearchPoint,
    ResearchQuery,
    ResearchReport,
    ResearchService,
)
from landwolf.schemas import AnalysisInput, Credentials, PropertyRecord, Registration, SearchQuery
from landwolf.sources import SOURCE_BY_ID, SOURCES
from landwolf.trust import property_evidence
from landwolf.version import VERSION, release


class BodyLimit:
    """Bound even chunked request bodies before JSON parsing; do not log their contents."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] in {"GET", "HEAD"}:
            await self.app(scope, receive, send)
            return
        # The studio authenticates before reading its separately bounded multimedia body.
        if scope["method"] == "POST" and scope["path"] == studio.PREFIX + "/run":
            await self.app(scope, receive, send)
            return
        body = bytearray()
        try:
            async with asyncio.timeout(10):
                while True:
                    message = await receive()
                    if message["type"] == "http.disconnect":
                        return
                    body.extend(message.get("body", b""))
                    limit = (
                        262144
                        if scope.get("path")
                        in {"/api/billing/webhook", "/api/admin/finance/import"}
                        else 16384
                    )
                    if len(body) > limit:
                        await JSONResponse({"detail": "Request is too large"}, 413)(
                            scope, receive, send
                        )
                        return
                    if not message.get("more_body", False):
                        break
        except TimeoutError:
            await JSONResponse({"detail": "Request timed out"}, 408)(scope, receive, send)
            return
        consumed = False

        async def bounded_receive() -> Message:
            nonlocal consumed
            if consumed:
                return await receive()
            consumed = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        await self.app(scope, bounded_receive, send)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine, factory = database(settings.database_url)
    provider = Catalog(factory, settings.licensed_listing_sources)
    research = ResearchService()
    mailer = recovery.Mailer(settings)

    @contextlib.asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        if settings.environment not in {"production", "staging"}:
            initialize(engine)
        with factory() as session:
            if session.scalars(select(SchemaVersion.version)).all() != [SCHEMA_VERSION]:
                raise RuntimeError(
                    "Run the explicit application schema initialization before serving"
                )
            billing.validate_live_setup(settings, session)
        task = asyncio.create_task(provider.run()) if settings.auto_sync else None
        trial_task = (
            asyncio.create_task(trials.run(factory, settings)) if trials.enabled(settings) else None
        )
        try:
            yield
        finally:
            if trial_task:
                trial_task.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await trial_task
            if task:
                task.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await task
            engine.dispose()

    app = FastAPI(
        title="LandWolf",
        version=VERSION,
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )
    app.state.factory, app.state.provider, app.state.settings = factory, provider, settings
    app.state.research = research
    app.state.mailer = mailer
    app.add_middleware(BodyLimit)
    hosts = []
    for origin in settings.trusted_origins:
        host = urlsplit(origin).hostname
        if host is None:
            raise ValueError("A public origin hostname is required")
        hosts.append(host)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts, www_redirect=False)

    @app.middleware("http")
    async def headers(request: Request, call_next: Any) -> Response:
        response: Response = await call_next(request)
        response.headers.update(
            {
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
                "Referrer-Policy": "strict-origin-when-cross-origin",
                "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
                # Leaflet needs dynamic inline positioning styles; scripts stay self-only.
                "Content-Security-Policy": (
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                    "img-src 'self' data: https://cdn.glo.texas.gov "
                    "https://dnr.alaska.gov https://tile.openstreetmap.org; "
                    "connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; "
                    "frame-ancestors 'none'; form-action 'self'"
                ),
            }
        )
        if request.url.path == "/studio":
            response.headers["Cache-Control"] = "no-store"
            response.headers["X-Robots-Tag"] = "noindex, nofollow"
            response.headers["Referrer-Policy"] = "no-referrer"
            response.headers["Content-Security-Policy"] = (
                "default-src 'none'; script-src 'self'; style-src 'self'; "
                "img-src 'self' data: https: blob:; media-src https: blob:; "
                "frame-src https: 'self'; worker-src 'self'; "
                "connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
            )
        elif request.url.path in {"/studio/cad", "/studio/cad/engine.js"}:
            response.headers["Cache-Control"] = "no-store"
            response.headers["X-Robots-Tag"] = "noindex, nofollow"
            response.headers["Referrer-Policy"] = "no-referrer"
            # Only the isolated CAD worker may compile WebAssembly. It has no network access.
            if request.url.path == "/studio/cad":
                response.headers["X-Frame-Options"] = "SAMEORIGIN"
                policy = (
                    "frame-ancestors 'self'; script-src 'self'; style-src 'self'; "
                    "img-src 'self' data:; worker-src 'self'"
                )
            else:
                policy = "frame-ancestors 'none'; script-src 'wasm-unsafe-eval'; worker-src 'none'"
            response.headers["Content-Security-Policy"] = (
                "default-src 'none'; connect-src 'none'; base-uri 'none'; "
                "form-action 'none'; " + policy
            )
        elif request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        elif request.url.path in {"/", "/lupuspec"} or request.url.path.startswith("/assets/"):
            # Stable asset names must revalidate after a deployment.
            response.headers["Cache-Control"] = "no-cache"
        if settings.secure_cookies:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        if settings.environment == "staging" or request.url.path.startswith("/api/"):
            response.headers["X-Robots-Tag"] = "noindex, nofollow"
        return response

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        # FastAPI's default errors include submitted inputs, potentially passwords.
        fields = [".".join(str(p) for p in err["loc"][1:]) for err in exc.errors()]
        return JSONResponse(
            {"detail": "Check the values in: " + ", ".join(fields)}, status_code=422
        )

    def db() -> Iterator[Session]:
        with factory() as session:
            yield session

    DB = Annotated[Session, Depends(db)]

    @app.get("/api/health")
    def health(session: DB) -> dict[str, Any]:
        try:
            session.execute(text("SELECT 1"))
            version = session.scalars(select(SchemaVersion.version)).all()
            if version != [SCHEMA_VERSION]:
                raise HTTPException(503, "Schema is not ready")
        except SQLAlchemyError as exc:
            raise HTTPException(503, "Database is not ready") from exc
        return {"status": "ok", "version": VERSION, "payments_enabled": settings.payments_enabled}

    @app.get("/api/version")
    def deployed_version() -> dict[str, str | None]:
        return release(settings.environment)

    @app.get("/api/session")
    def current(request: Request, response: Response, session: DB) -> dict[str, Any]:
        try:
            account = auth.authenticate(request, session, settings, response=response)
        except HTTPException as exc:
            if exc.status_code != 401:
                raise
            return {
                "authenticated": False,
                "payments_enabled": settings.payments_enabled,
                "version": VERSION,
                "environment": settings.environment,
                "email_delivery_enabled": app.state.mailer.enabled,
                "feedback_trial_enabled": trials.enabled(settings),
            }
        return {
            "authenticated": True,
            "version": VERSION,
            "email": account.email,
            "csrf": request.state.login.csrf,
            "email_verified": recovery.verified(session, account.id),
            "email_delivery_enabled": app.state.mailer.enabled,
            "feedback_trial_enabled": trials.enabled(settings),
            "environment": settings.environment,
            "is_owner": settings.owner_account_id == account.id,
            "access_override": admin.entitlement(session, account, settings),
            "billing": billing.access(session, account, settings),
        }

    @app.post("/api/auth/recovery", status_code=202)
    def request_recovery(
        body: recovery.EmailRequest,
        request: Request,
        session: DB,
        tasks: BackgroundTasks,
    ) -> dict[str, str]:
        return recovery.request_action(
            str(body.email), "reset", request, session, settings, app.state.mailer, factory, tasks
        )

    @app.post("/api/auth/verification", status_code=202)
    def request_verification(
        request: Request,
        session: DB,
        tasks: BackgroundTasks,
    ) -> dict[str, str]:
        account = auth.authenticate(request, session, settings, write=True)
        return recovery.request_action(
            account.email, "verify", request, session, settings, app.state.mailer, factory, tasks
        )

    def action_guard(request: Request, session: Session) -> None:
        auth.origin_guard(request, settings)
        ip = request.client.host if request.client else "unknown"
        auth.limit(session, f"token:ip:{ip}", 10, 600)

    @app.post("/api/auth/reset-password")
    def reset_password(
        body: recovery.ResetRequest, request: Request, response: Response, session: DB
    ) -> dict[str, str]:
        action_guard(request, session)
        recovery.consume(session, body.token, "reset", body.password)
        response.delete_cookie(
            auth.COOKIE, path="/", secure=settings.secure_cookies, httponly=True, samesite="strict"
        )
        return {
            "message": "Password updated. All sessions signed out. Sign in with your new password."
        }

    @app.post("/api/auth/verify-email")
    def verify_email(body: recovery.TokenRequest, request: Request, session: DB) -> dict[str, str]:
        action_guard(request, session)
        recovery.consume(session, body.token, "verify")
        return {"message": "Email address verified. You can return to LandWolf."}

    @app.get("/api/capabilities")
    def application_capabilities(request: Request, session: DB) -> dict[str, Any]:
        admin.require_owner(request, session, settings, write=False)
        return {
            "version": 1,
            "priorities": capabilities(),
            "email_delivery_enabled": app.state.mailer.enabled,
            "feedback_trial_enabled": trials.enabled(settings),
        }

    @app.post("/api/auth/register", status_code=201)
    def register(
        credentials: Registration, request: Request, response: Response, session: DB
    ) -> dict[str, str]:
        return auth.sign_in(credentials, request, response, session, settings, register=True)

    @app.post("/api/auth/login")
    def login(
        credentials: Credentials, request: Request, response: Response, session: DB
    ) -> dict[str, str]:
        return auth.sign_in(credentials, request, response, session, settings, register=False)

    @app.get("/api/billing/status")
    def billing_status(request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, touch=False)
        billing.claim_invitation(session, account, settings)
        return billing.access(session, account, settings)

    @app.post("/api/billing/refresh")
    def refresh_billing(request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"billing-refresh:{account.id}", 6, 60)
        if settings.payments_enabled:
            trials.reconcile_setup(session, account, settings)
            session.commit()
            billing.refresh_customer(session, account, settings, force=True)
        return billing.access(session, account, settings)

    @app.post("/api/trial/checkout")
    def trial_checkout(body: trials.AcceptInput, request: Request, session: DB) -> dict[str, str]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"trial-checkout:{account.id}", 6, 60)
        return trials.checkout(session, account, settings, body)

    @app.post("/api/trial/feedback")
    def trial_feedback(body: trials.ResponseInput, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"trial-feedback:{account.id}", 10, 60)
        return trials.submit(session, account, settings, body)

    @app.post("/api/trial/cancel")
    def trial_cancel(request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        return trials.cancel(session, account, settings)

    @app.post("/api/billing/checkout")
    def create_checkout(
        body: billing.CheckoutInput, request: Request, session: DB
    ) -> dict[str, str]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"billing-checkout:{account.id}", 6, 60)
        return billing.checkout(session, account, settings, body)

    @app.post("/api/billing/portal")
    def create_portal(request: Request, session: DB) -> dict[str, str]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"billing-portal:{account.id}", 6, 60)
        return billing.portal(session, account, settings)

    @app.post("/api/billing/webhook")
    async def stripe_webhook(request: Request, session: DB) -> dict[str, bool]:
        event = billing.verified_event(
            await request.body(), request.headers.get("Stripe-Signature", ""), settings
        )
        # The body is verified before any entitlement work. Bounded synchronous
        # Stripe/SQL work runs off the async event loop, just like sync routes.
        from starlette.concurrency import run_in_threadpool

        return await run_in_threadpool(billing.webhook, session, event, settings)

    @app.get("/api/feedback")
    def feedback_status(request: Request, session: DB) -> dict[str, Any]:
        # Reminder polling must not renew a persistent login or record user activity.
        account = auth.authenticate(request, session, settings, touch=False)
        billing.claim_invitation(session, account, settings)
        result = feedback.status(session, account, settings=settings)
        result["self_service_trial"] = trials.status(session, account, settings)
        if settings.payments_enabled:
            result["access_allowed"] = billing.access(session, account, settings)["allowed"]
        result["pilot_reserved"] = billing.pilot_reserved(session, account, settings)
        return result

    @app.post("/api/feedback/accept")
    def accept_feedback_pilot(
        body: feedback.AcceptInput, request: Request, session: DB
    ) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"feedback:{account.id}", 10)
        return feedback.accept(session, account, body)

    @app.post("/api/feedback/responses")
    def submit_feedback(
        body: feedback.SurveyInput, request: Request, session: DB
    ) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"feedback:{account.id}", 10)
        return feedback.submit(session, account, body)

    @app.get("/api/admin/feedback")
    def feedback_cohort(request: Request, session: DB) -> dict[str, Any]:
        return feedback.cohort(request, session, settings)

    @app.get("/api/admin/feedback/responses")
    def feedback_responses(request: Request, session: DB) -> dict[str, Any]:
        return feedback.report(request, session, settings)

    @app.get("/api/admin/feedback/users.csv")
    def feedback_users_csv(request: Request, session: DB) -> Response:
        return feedback_export.users_csv(request, session, settings)

    @app.post("/api/admin/accounts/{account_id}/feedback-pilot", status_code=201)
    def invite_feedback_pilot(
        account_id: str, body: feedback.InviteInput, request: Request, session: DB
    ) -> dict[str, Any]:
        return feedback.invite(request, session, settings, account_id, body)

    @app.delete("/api/admin/accounts/{account_id}/feedback-pilot")
    def revoke_feedback_pilot(
        account_id: str, body: feedback.RevokeInput, request: Request, session: DB
    ) -> dict[str, Any]:
        return feedback.revoke(request, session, settings, account_id, body)

    @app.get("/api/admin/accounts")
    def admin_accounts(request: Request, session: DB) -> dict[str, Any]:
        return admin.accounts(request, session, settings)

    @app.get("/api/admin/finance")
    def owner_finance(request: Request, session: DB) -> dict[str, Any]:
        return finance.dashboard(request, session, settings)

    @app.post("/api/admin/finance/refresh")
    def finance_refresh(request: Request, session: DB) -> dict[str, Any]:
        return finance.refresh(request, session, settings)

    @app.post("/api/admin/finance/lupuspec/entries", status_code=201)
    def lupuspec_finance_entry(
        body: finance.LupuSpecEntryInput, request: Request, session: DB
    ) -> dict[str, Any]:
        return finance.add_lupuspec_entry(request, session, settings, body)

    @app.post("/api/admin/finance/expenses", status_code=201)
    def finance_expense(
        body: finance.ExpenseInput, request: Request, session: DB
    ) -> dict[str, Any]:
        return finance.add_expense(request, session, settings, body)

    @app.post("/api/admin/finance/import")
    def finance_import(body: finance.ImportInput, request: Request, session: DB) -> dict[str, Any]:
        return finance.import_expenses(request, session, settings, body)

    @app.put("/api/admin/finance/plan")
    def finance_plan(body: finance.PlanInput, request: Request, session: DB) -> dict[str, Any]:
        return finance.save_plan(request, session, settings, body)

    @app.post("/api/admin/accounts/{account_id}/complimentary-access", status_code=201)
    def grant_complimentary_access(
        account_id: str, body: admin.ExemptionGrant, request: Request, session: DB
    ) -> dict[str, Any]:
        return admin.grant(request, session, settings, account_id, body)

    @app.delete("/api/admin/accounts/{account_id}/complimentary-access")
    def revoke_complimentary_access(
        account_id: str, body: admin.ExemptionRevoke, request: Request, session: DB
    ) -> dict[str, Any]:
        return admin.revoke(request, session, settings, account_id, body)

    @app.get("/api/admin/audit")
    def admin_audit(request: Request, session: DB) -> dict[str, Any]:
        return admin.audit(request, session, settings)

    @app.post("/api/auth/logout")
    def logout(request: Request, response: Response, session: DB) -> dict[str, bool]:
        auth.authenticate(request, session, settings, write=True)
        session.execute(
            delete(LoginSession).where(LoginSession.token_hash == request.state.login.token_hash)
        )
        session.commit()
        response.delete_cookie(
            auth.COOKIE, path="/", secure=settings.secure_cookies, httponly=True, samesite="strict"
        )
        return {"ok": True}

    @app.get("/api/source-options")
    def source_options(request: Request, session: DB) -> list[dict[str, Any]]:
        auth.authenticate(request, session, settings)
        # Static filter metadata only: no source health, counts, accounts or CRM data.
        return [
            {
                "id": d.id,
                "name": d.name,
                "states": list(d.states),
                "categories": list(d.categories),
                "external_searches": list(commercial.PAGE_GROUPS.get(d.id, ())),
                "import_enabled": d.id in provider.providers,
            }
            for d in SOURCES
            if d.automated or d.id in commercial.PAGE_GROUPS
        ]

    @app.get("/api/sources")
    def sources(request: Request, session: DB) -> dict[str, Any]:
        admin.require_owner(request, session, settings, write=False)
        return {
            "sources": provider.statuses(),
            "states": provider.coverage(),
            "counties": provider.county_coverage(),
            "research_sources": list(RESEARCH_SOURCES),
            "payments_enabled": settings.payments_enabled,
        }

    @app.post("/api/research")
    async def research_location(
        query: ResearchQuery, request: Request, session: DB
    ) -> ResearchReport:
        account = auth.authenticate(request, session, settings, write=True)
        billing.require_access(session, account, settings)
        auth.limit(session, f"research:{account.id}", 12)
        auth.limit(session, "research:shared", 40)
        point = None
        if query.listing_id:
            item = session.get(Listing, query.listing_id)
            if item is None:
                raise HTTPException(404, "Property not found")
            record = PropertyRecord.model_validate(item.payload)
            if record.latitude is None or record.longitude is None:
                raise HTTPException(
                    422, "No published point is available. Use an address or verified coordinates."
                )
            point = ResearchPoint(
                latitude=record.latitude,
                longitude=record.longitude,
                label=record.title,
                basis="Source-published coordinate",
                state=record.state,
            )
        # Release the database connection before bounded upstream I/O.
        session.close()
        try:
            return await research.lookup(query, point)
        except ResearchBusy as exc:
            raise HTTPException(
                503,
                "Property research is busy. Please try again shortly.",
                headers={"Retry-After": "5"},
            ) from exc

    def record_payload(item: Listing, session: Session) -> dict[str, Any]:
        record = PropertyRecord.model_validate(item.payload)
        value = record.model_dump(mode="json")
        location = source_location(record)
        value.update(
            active=item.active,
            research_location=location.model_dump() if location else None,
            trust=property_evidence(record, session.get(SourceState, record.source)),
        )
        today = datetime.now(UTC).date().isoformat()
        if any(
            value.get(key) and value[key] < today for key in ("auction_date", "bidding_deadline")
        ):
            value.update(active=False, sale_status="Date passed — verify outcome")
        return value

    @app.post("/api/search")
    def search(query: SearchQuery, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        billing.require_access(session, account, settings)
        auth.limit(session, f"search:{account.id}", 60)
        if query.source is not None and query.source not in SOURCE_BY_ID:
            raise HTTPException(422, "Select a known source")
        sources = provider.statuses(query.state, query.category, query.source)
        supported = any(source["automated"] for source in sources)
        stmt = select(Listing).where(
            Listing.active.is_(True),
            *current_sale_conditions(datetime.now(UTC).date().isoformat()),
        )
        if query.state != "US":
            stmt = stmt.where(Listing.payload["state"].as_string() == query.state)
        if query.category != "all":
            stmt = stmt.where(Listing.payload["category"].as_string() == query.category)
        if query.source:
            stmt = stmt.where(Listing.source == query.source)
        if query.location.strip():
            location = func.lower(
                func.coalesce(Listing.payload["county"].as_string(), "")
                + " "
                + func.coalesce(Listing.payload["tract"].as_string(), "")
                + " "
                + func.coalesce(Listing.payload["title"].as_string(), "")
                + " "
                + func.coalesce(Listing.payload["location_description"].as_string(), "")
            )
            stmt = stmt.where(location.contains(query.location.strip().lower(), autoescape=True))
        acreage = Listing.payload["acres"].as_float()
        price = Listing.payload["asking_price"].as_float()
        if query.min_acres > 0:
            stmt = stmt.where(acreage >= query.min_acres)
        if query.max_price is not None:
            stmt = stmt.where(price <= query.max_price)
        total = session.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        key = (
            Listing.payload["county"].as_string()
            if query.sort == "county"
            else (acreage if query.sort == "acres_desc" else price)
        )
        order = key.desc() if query.sort in {"price_desc", "acres_desc"} else key.asc()
        # Map inventory follows the same filters, independently of list pagination.
        # Keep the response bounded and never infer missing source coordinates.
        mapped = stmt.where(
            Listing.payload["latitude"].as_float().is_not(None),
            Listing.payload["longitude"].as_float().is_not(None),
        )
        map_total = session.scalar(select(func.count()).select_from(mapped.subquery())) or 0
        map_limit = 1000
        map_results = [
            {
                "id": item.id,
                **{
                    field: item.payload.get(field)
                    for field in ("tract", "asking_price", "latitude", "longitude")
                },
            }
            for item in session.scalars(
                mapped.order_by(order.nullslast(), Listing.id).limit(map_limit)
            )
        ]
        stmt = (
            stmt.order_by(order.nullslast(), Listing.id)
            .offset((query.page - 1) * query.page_size)
            .limit(query.page_size)
        )
        rows = [record_payload(item, session) for item in session.scalars(stmt)]
        return {
            "results": rows,
            "map_results": map_results,
            "map_total": map_total,
            "map_limit": map_limit,
            "total": total,
            "page": query.page,
            "page_size": query.page_size,
            "coverage_supported": supported,
            "sources": sources if settings.owner_account_id == account.id else [],
            "data_attention": any(
                source["automated"] and (source["status"] != "ready" or source["stale"])
                for source in sources
            ),
            "coverage_note": (
                "Partial source coverage in all 50 states. Counts reflect connected "
                "inventories, not all properties or county sales. Unknown price/acreage is "
                "excluded when that numeric filter is applied."
            ),
        }

    @app.get("/api/properties/{listing_id}")
    def detail(listing_id: str, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings)
        billing.require_access(session, account, settings)
        item = session.get(Listing, listing_id)
        if item is None:
            retained = session.get(ResearchCase, (account.id, listing_id))
            if retained is None:
                raise HTTPException(404, "Property not found")
            item = Listing(
                id=listing_id,
                source=retained.source_snapshot["source"],
                active=False,
                payload=retained.source_snapshot,
            )
        return record_payload(item, session)

    def owned_hunt(session: Session, account_id: str, hunt_id: str) -> Hunt:
        item = session.get(Hunt, hunt_id)
        if item is None or item.account_id != account_id:
            raise HTTPException(404, "Hunt not found")
        return item

    def hunt_payload(item: Hunt) -> dict[str, Any]:
        return {
            "id": item.id,
            "name": item.name,
            "criteria": item.criteria,
            "revision": item.revision,
            "active": item.active,
            "created_at": item.created_at,
            "updated_at": item.updated_at,
        }

    @app.get("/api/hunts")
    def hunts(request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings)
        rows = session.scalars(
            select(Hunt).where(Hunt.account_id == account.id).order_by(Hunt.created_at.desc())
        ).all()
        return {
            "hunts": [hunt_payload(row) for row in rows],
            "limit": hunt.MAX_HUNTS,
            "email_alerts_available": False,
        }

    @app.post("/api/hunts", status_code=201)
    def create_hunt(body: hunt.HuntInput, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        billing.require_access(session, account, settings)
        auth.limit(session, f"hunt-write:{account.id}", 12)
        if not body.name.strip():
            raise HTTPException(422, "Give this Hunt a name")
        # Serialize the per-account limit across concurrent requests on PostgreSQL.
        session.execute(select(Account.id).where(Account.id == account.id).with_for_update())
        count = (
            session.scalar(
                select(func.count())
                .select_from(Hunt)
                .where(Hunt.account_id == account.id, Hunt.active.is_(True))
            )
            or 0
        )
        if count >= hunt.MAX_HUNTS:
            raise HTTPException(409, "Pause a Hunt before creating another")
        now = int(time.time())
        row = Hunt(
            id=str(uuid.uuid4()),
            account_id=account.id,
            name=body.name.strip(),
            criteria=body.criteria.model_dump(),
            revision=1,
            active=True,
            created_at=now,
            updated_at=now,
        )
        session.add(row)
        # Preferences are durable before optional matching touches source records.
        # A malformed listing or a match-table failure must not discard this Hunt.
        try:
            session.commit()
        except SQLAlchemyError as exc:
            session.rollback()
            logging.getLogger(__name__).warning("Hunt save failed (%s)", type(exc).__name__)
            raise HTTPException(503, "Your Hunt could not be saved. Please try again.") from exc
        saved = hunt_payload(row)
        try:
            results = hunt.refresh(session, row, now=now)
            session.commit()
        except (ValueError, SQLAlchemyError) as exc:
            session.rollback()
            logging.getLogger(__name__).warning(
                "Hunt matching unavailable after save (%s)", type(exc).__name__
            )
            return {
                **saved,
                "matching_status": "unavailable",
                "matching_message": (
                    "Hunt saved. Matching is temporarily unavailable. Try View matches again."
                ),
                "matches": [],
                "needs_review": [],
                "evaluated_at": None,
                "coverage_note": (
                    "Current matches could not be checked; this is not a zero-match result."
                ),
            }
        return {**saved, **results, "matching_status": "ready"}

    @app.patch("/api/hunts/{hunt_id}")
    def update_hunt(
        hunt_id: str, body: hunt.HuntUpdate, request: Request, session: DB
    ) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        auth.limit(session, f"hunt-write:{account.id}", 12)
        row = owned_hunt(session, account.id, hunt_id)
        if body.name is not None and not body.name.strip():
            raise HTTPException(422, "Give this Hunt a name")
        if body.active is True and not row.active:
            session.execute(select(Account.id).where(Account.id == account.id).with_for_update())
            count = (
                session.scalar(
                    select(func.count())
                    .select_from(Hunt)
                    .where(Hunt.account_id == account.id, Hunt.active.is_(True))
                )
                or 0
            )
            if count >= hunt.MAX_HUNTS:
                raise HTTPException(409, "Three Hunts are already active")
        if body.name is not None:
            row.name = body.name.strip()
        if body.active is not None:
            row.active = body.active
        if body.criteria is not None:
            row.criteria = body.criteria.model_dump()
            row.revision += 1
            session.execute(delete(HuntEvent).where(HuntEvent.hunt_id == row.id))
        row.updated_at = int(time.time())
        session.commit()
        return hunt_payload(row)

    @app.delete("/api/hunts/{hunt_id}")
    def delete_hunt(hunt_id: str, request: Request, session: DB) -> dict[str, bool]:
        account = auth.authenticate(request, session, settings, write=True)
        hunt.remove_hunt(session, owned_hunt(session, account.id, hunt_id))
        session.commit()
        return {"deleted": True}

    @app.get("/api/hunts/{hunt_id}/matches")
    def hunt_matches(hunt_id: str, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings)
        billing.require_access(session, account, settings)
        auth.limit(session, f"hunt-read:{account.id}", 30)
        row = owned_hunt(session, account.id, hunt_id)
        if not row.active:
            return {"paused": True, "matches": [], "needs_review": []}
        try:
            result = hunt.refresh(session, row)
            session.commit()
        except (ValueError, SQLAlchemyError) as exc:
            session.rollback()
            logging.getLogger(__name__).warning("Hunt matching failed (%s)", type(exc).__name__)
            raise HTTPException(
                503,
                "Your Hunt is saved, but matching is temporarily unavailable. Please try again.",
            ) from exc
        return {"paused": False, "revision": row.revision, **result}

    @app.get("/api/hunts/{hunt_id}/events")
    def hunt_events(hunt_id: str, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings)
        billing.require_access(session, account, settings)
        row = owned_hunt(session, account.id, hunt_id)
        events = session.scalars(
            select(HuntEvent)
            .where(HuntEvent.hunt_id == row.id)
            .order_by(HuntEvent.created_at.desc())
            .limit(50)
        ).all()
        return {
            "events": [
                {
                    "listing_id": e.listing_id,
                    "kind": e.kind,
                    "message": e.message,
                    "created_at": e.created_at,
                }
                for e in events
            ]
        }

    @app.post("/api/analysis")
    def analysis(spec: AnalysisInput, request: Request, session: DB) -> dict[str, Any]:
        account = auth.authenticate(request, session, settings, write=True)
        billing.require_access(session, account, settings)
        auth.limit(session, f"analysis:{account.id}", 10)
        return analyze(spec)

    crm.register(app, settings, factory)
    studio.register(app, settings, factory)
    lupuspec.register(app, settings, factory)
    customer_portal.register(app, settings, factory)
    factory_bridge.register(app, settings, factory)
    research_workspace.register(app, settings, factory)

    static = Path(__file__).resolve().parent / "static"
    if static.is_dir():
        index_template = (static / "index.html").read_text(encoding="utf-8")
        public_pages.register(app, settings)
        app.mount("/assets", StaticFiles(directory=static / "assets"), name="assets")

        @app.get("/lupuspec", include_in_schema=False)
        def lupuspec_portal() -> FileResponse:
            return FileResponse(static / "lupuspec.html", media_type="text/html")

        app.add_api_route(
            "/lupuspec/",
            public_pages.canonical_redirect("/lupuspec"),
            methods=["GET"],
            include_in_schema=False,
        )

        @app.get("/meals", include_in_schema=False)
        def meals() -> FileResponse:
            return FileResponse(
                static / "assets" / "meals" / "index.html",
                media_type="text/html",
                headers={"Cache-Control": "no-cache"},
            )

        app.add_api_route(
            "/meals/",
            public_pages.canonical_redirect("/meals"),
            methods=["GET"],
            include_in_schema=False,
        )

        @app.get("/trial-terms", include_in_schema=False)
        def trial_terms() -> FileResponse:
            return FileResponse(static / "assets" / "trial-terms.html")

        @app.get("/", include_in_schema=False)
        def index() -> HTMLResponse:
            return HTMLResponse(
                public_pages.render_home(index_template, trial_enabled=trials.enabled(settings))
            )

        @app.get("/favicon.svg", include_in_schema=False)
        def favicon() -> FileResponse:
            return FileResponse(static / "favicon.svg")

    return app
