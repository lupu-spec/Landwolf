"""XField model discovery and the offline reference from Brutal's individual model pages."""

import re
from dataclasses import dataclass, replace
from typing import Any, Literal

Kind = Literal["chat", "image", "video"]
IDENTIFIER = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}\Z")
ALWAYS = ("low", "high", "max")
LEVELS = ("none", *ALWAYS)
DEEPSEEK = ("none", "low", "high", "xhigh", "max")
WAN = tuple(
    f"{size}p{shape}" for shape in ("", "_portrait", "_square") for size in (720, 480, 1080)
)
SIZES = ("portrait", "square", "landscape", "wide")


@dataclass(frozen=True)
class Model:
    id: str
    name: str
    page: str
    description: str
    kind: Kind = "chat"
    context: str = ""
    output: int = 0
    efforts: tuple[str, ...] = ()
    images: int = 0
    video: bool = False
    required: bool = False
    sizes: tuple[str, ...] = ()
    schema: dict[str, Any] | None = None
    temperature: bool = True


# The overview and the smaller docs table differ. Include both Ergo builds and both Wan routes.
# The Qwen edit page requires lookup by name, so its offline entry has no callable ID.
REFERENCE = (
    Model(
        "kimi-k3.1-pro-uncensored",
        "Kimi K3.1 Pro",
        "kimi-k3-1-pro",
        "Complex code, research and video analysis",
        context="1M",
        output=922000,
        efforts=ALWAYS,
        images=4,
        video=True,
    ),
    Model(
        "glm-5.4-uncensored",
        "GLM 5.4",
        "glm-5-4",
        "Coding with screenshots",
        context="1M",
        output=128000,
        efforts=ALWAYS,
        images=4,
    ),
    Model(
        "deepseek-v4.1-flash-1214-uncensored",
        "DeepSeek V4.1 Flash 1214",
        "deepseek-v4-1-flash-1214",
        "Long coding tasks",
        context="1M",
        output=128000,
        efforts=DEEPSEEK,
        images=4,
    ),
    Model(
        "qwen-4-35b-a3b-uncensored",
        "Qwen 4 35B A3B",
        "qwen-4-35b-a3b",
        "Fast coding and planning",
        context="256K",
        output=128000,
        efforts=ALWAYS,
    ),
    Model(
        "ergo-1.0-uncensored",
        "Amazon Ergo 1.0",
        "amazon-ergo-uncensored-api",
        "Long software projects",
        context="1M",
        output=512000,
    ),
    Model(
        "deepseek-v4.1-flash-1017-uncensored",
        "DeepSeek V4.1 Flash 1017",
        "deepseek-v4-1-flash-1017",
        "Debugging and reasoning",
        context="1M",
        output=64000,
        efforts=DEEPSEEK,
        images=4,
    ),
    Model(
        "glm-5.3-uncensored",
        "GLM 5.3",
        "glm-5-3",
        "Reports and large code changes",
        context="1M",
        output=128000,
        efforts=LEVELS,
    ),
    Model(
        "glm-5.3-flash-uncensored",
        "GLM 5.3 Flash",
        "glm-5-3-flash",
        "Extraction and labeling",
        context="1M",
        output=32000,
        efforts=LEVELS,
        images=4,
    ),
    Model(
        "qwen-3.8-27b-uncensored",
        "Qwen 3.8 27B",
        "qwen-3-8-27b",
        "Quick drafts and chat",
        context="128K",
        output=32000,
        efforts=("none", "high"),
        images=4,
    ),
    Model(
        "ergo-1.0-cyber",
        "Amazon Ergo 1.0 Cyber",
        "amazon-ergo",
        "Security reviews",
        context="1M",
        output=128000,
        efforts=LEVELS,
    ),
    Model(
        "krea2-gonzalomo-v4-snapshot",
        "Krea 2",
        "krea-2",
        "Create a photo from text",
        "image",
        sizes=SIZES,
    ),
    Model(
        "",
        "Qwen Image Edit 2511",
        "qwen-image-edit-2511",
        "Edit or combine 1–3 images",
        "image",
        images=3,
        required=True,
        sizes=("square", "portrait", "landscape", "wide"),
    ),
    Model(
        "pinkcherry-1.8",
        "LTX-2.3",
        "ltx-2-3",
        "Text or first frame to video with sound",
        "video",
        images=1,
        sizes=("standard", "draft", "native", "sample"),
    ),
    Model(
        "wan-3.0-prime-uncensored",
        "Wan 3.0 Prime",
        "wan-3-0-prime",
        "Animate 1–9 reference images",
        "video",
        images=9,
        required=True,
        sizes=WAN,
    ),
    Model(
        "wan-3.0-prime-i2v-uncensored",
        "Wan 3.0 Prime · First frame",
        "wan-3-0-prime",
        "Use one image as the opening frame",
        "video",
        images=1,
        required=True,
        sizes=WAN,
    ),
    Model(
        "happywan-prime-pro-uncensored",
        "HappyWan Prime Pro",
        "happywan-prime-pro",
        "Video with sound from 1–9 images",
        "video",
        images=9,
        required=True,
        sizes=WAN,
    ),
    Model(
        "minimax-h3-ref2va",
        "MiniMax H3",
        "minimax-h3",
        "High-resolution video from 1–9 images",
        "video",
        images=9,
        required=True,
        sizes=("standard", "draft", "native", "portrait", "square"),
    ),
)


def discover(lists: dict[Kind, list[Any]]) -> list[Model]:
    """Use authenticated IDs, preserving the published capabilities where metadata is sparse."""
    result: dict[str, Model] = {}
    for kind, rows in lists.items():
        for item in rows[:256]:
            if not isinstance(item, dict):
                continue
            key = item.get("id")
            if not isinstance(key, str) or not IDENTIFIER.fullmatch(key):
                continue
            label = str(item.get("name") or key)[:100]
            match = next((m for m in REFERENCE if m.id == key), None)
            if kind == "image" and re.search("qwen.*edit", (label + key).lower()):
                match = next(m for m in REFERENCE if not m.id)
            if match and match.kind != kind:
                continue
            if kind == "chat" and item.get("kind") in ("image", "video"):
                continue
            model = match or Model(key, label, "docs/models", "Available on this key", kind)
            schema = item.get("input_schema")
            if kind != "chat":
                if not match and not isinstance(schema, dict):
                    continue
                result[key] = replace(
                    model, id=key, schema=schema if isinstance(schema, dict) else None
                )
                continue
            params = item.get("supported_parameters")
            arch = item.get("architecture")
            inputs = arch.get("input_modalities") if isinstance(arch, dict) else None
            reasoning = item.get("reasoning")
            efforts = model.efforts
            if isinstance(reasoning, dict):
                levels = reasoning.get("levels") or reasoning.get("supported_efforts")
                if isinstance(levels, list):
                    efforts = tuple(e for e in DEEPSEEK if e in levels)
                elif reasoning.get("effort_mode") == "toggle":
                    efforts = ("none", "high")
            output = item.get("max_output_tokens")
            context = item.get("context_length")
            result[key] = replace(
                model,
                efforts=efforts,
                output=output if isinstance(output, int) and output > 0 else model.output or 32000,
                context=model.context or (f"{context:,}" if isinstance(context, int) else ""),
                images=model.images or (4 if isinstance(inputs, list) and "image" in inputs else 0),
                video=model.video or (isinstance(inputs, list) and "video" in inputs),
                temperature=not isinstance(params, list) or "temperature" in params,
            )
    return list(result.values())
