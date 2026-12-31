import { strToU8, zipSync } from "fflate";

const office =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const sheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel = "http://schemas.openxmlformats.org/package/2006/relationships";
const type =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const xml = (content: string) =>
  strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + content);
function cell(value: string) {
  // Model text is data. Never interpret it as a formula or external reference.
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value) && value.length <= 15)
    return '<c t="n"><v>' + value + "</v></c>";
  const text = value
    .replace(/[\p{Cc}\p{Cs}]/gu, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return (
    '<c t="inlineStr"><is><t xml:space="preserve">' + text + "</t></is></c>"
  );
}
export function spreadsheet(rows: string[][]) {
  const relationships = (kind: string, target: string) =>
    xml(
      '<Relationships xmlns="' +
        rel +
        '"><Relationship Id="rId1" Type="' +
        office +
        "/" +
        kind +
        '" Target="' +
        target +
        '"/></Relationships>',
    );
  const table = rows
    .map((row) => "<row>" + row.map(cell).join("") + "</row>")
    .join("");
  const bytes = zipSync({
    "[Content_Types].xml": xml(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="' +
        type +
        '.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    "_rels/.rels": relationships("officeDocument", "xl/workbook.xml"),
    "xl/workbook.xml": xml(
      '<workbook xmlns="' +
        sheet +
        '" xmlns:r="' +
        office +
        '"><sheets><sheet name="Results" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": relationships(
      "worksheet",
      "worksheets/sheet1.xml",
    ),
    "xl/worksheets/sheet1.xml": xml(
      '<worksheet xmlns="' +
        sheet +
        '"><sheetFormatPr defaultColWidth="22" defaultRowHeight="16"/><sheetData>' +
        table +
        "</sheetData></worksheet>",
    ),
  });
  return new Blob([new Uint8Array(bytes)], { type });
}
