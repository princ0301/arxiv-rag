import fitz

fitz.TOOLS.mupdf_display_errors(False)
fitz.TOOLS.mupdf_display_warnings(False)


def parse_pdf(pdf_path: str, metadata: dict) -> dict:
    doc = fitz.open(pdf_path)
    pages = []

    for page_num, page in enumerate(doc, start=1):
        text = page.get_text("text").strip()
        if text:
            pages.append({"page": page_num, "text": text})

    doc.close()

    full_text = "\n\n".join(p["text"] for p in pages)
 
    return {
        "doc_id": metadata["doc_id"],
        "title": metadata["title"],
        "authors": metadata["authors"],
        "date": metadata["date"],
        "source": pdf_path,
        "text": full_text,
        "pages": pages,
    }
