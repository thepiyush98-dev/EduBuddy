from io import BytesIO
from pypdf import PdfReader


def extract_text_from_pdf(file_bytes: bytes) -> dict:
    reader = PdfReader(BytesIO(file_bytes))

    if reader.is_encrypted:
        raise ValueError("Password-protected PDFs are not supported.")

    extracted_text = []

    for page in reader.pages:
        text = page.extract_text() or ""
        extracted_text.append(text)

    full_text = "\n".join(extracted_text).strip()

    if not full_text:
        raise ValueError("No readable text found in this PDF.")

    return {
        "total_pages": len(reader.pages),
        "extracted_text": full_text,
        "character_count": len(full_text)
    }
