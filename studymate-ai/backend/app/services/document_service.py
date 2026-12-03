"""Document processing service — text extraction + chunking + embedding."""
import os
import io
import logging
from pathlib import Path
from typing import Optional
from app.core.config import get_settings
from app.services.watsonx_service import watsonx_service

logger = logging.getLogger(__name__)
settings = get_settings()


class DocumentProcessor:
    def extract_text(self, file_path: str, file_type: str) -> str:
        """Extract text from various file types."""
        fp = Path(file_path)
        if not fp.exists():
            return ""

        try:
            if file_type == "pdf":
                return self._extract_pdf(file_path)
            elif file_type in ("docx", "doc"):
                return self._extract_docx(file_path)
            elif file_type in ("pptx", "ppt"):
                return self._extract_pptx(file_path)
            elif file_type == "txt":
                return fp.read_text(encoding="utf-8", errors="ignore")
            elif file_type in ("jpg", "jpeg", "png", "gif", "bmp", "tiff"):
                return self._extract_image_ocr(file_path)
            else:
                return ""
        except Exception as e:
            logger.error(f"Text extraction failed for {file_path}: {e}")
            return ""

    def _extract_pdf(self, path: str) -> str:
        try:
            import PyPDF2
            with open(path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                return "\n\n".join(
                    page.extract_text() or "" for page in reader.pages
                )
        except ImportError:
            logger.warning("PyPDF2 not installed, cannot extract PDF text")
            return "[PDF text extraction requires PyPDF2]"

    def _extract_docx(self, path: str) -> str:
        try:
            from docx import Document
            doc = Document(path)
            return "\n".join(para.text for para in doc.paragraphs if para.text.strip())
        except ImportError:
            logger.warning("python-docx not installed")
            return "[DOCX extraction requires python-docx]"

    def _extract_pptx(self, path: str) -> str:
        try:
            from pptx import Presentation
            prs = Presentation(path)
            texts = []
            for slide in prs.slides:
                for shape in slide.shapes:
                    if hasattr(shape, "text") and shape.text.strip():
                        texts.append(shape.text)
            return "\n\n".join(texts)
        except ImportError:
            logger.warning("python-pptx not installed")
            return "[PPTX extraction requires python-pptx]"

    def _extract_image_ocr(self, path: str) -> str:
        try:
            import pytesseract
            from PIL import Image
            if settings.TESSERACT_CMD:
                pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
            img = Image.open(path)
            return pytesseract.image_to_string(img)
        except ImportError:
            logger.warning("pytesseract/Pillow not installed, cannot do OCR")
            return "[OCR requires pytesseract and Pillow]"
        except Exception as e:
            logger.error(f"OCR failed: {e}")
            return ""

    def chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
        """Split text into overlapping chunks for embedding."""
        if not text:
            return []
        words = text.split()
        chunks = []
        step = chunk_size - overlap
        for i in range(0, len(words), step):
            chunk = " ".join(words[i:i + chunk_size])
            if chunk.strip():
                chunks.append(chunk)
        return chunks

    def get_page_count(self, file_path: str, file_type: str) -> int:
        try:
            if file_type == "pdf":
                import PyPDF2
                with open(file_path, "rb") as f:
                    return len(PyPDF2.PdfReader(f).pages)
            elif file_type in ("pptx", "ppt"):
                from pptx import Presentation
                return len(Presentation(file_path).slides)
            return 0
        except Exception:
            return 0


class VectorStoreService:
    """ChromaDB vector store for document retrieval."""

    def __init__(self):
        self._client = None
        self._collection = None

    def _get_collection(self):
        if self._collection:
            return self._collection
        try:
            import chromadb
            os.makedirs(settings.CHROMA_PERSIST_DIR, exist_ok=True)
            self._client = chromadb.PersistentClient(path=settings.CHROMA_PERSIST_DIR)
            self._collection = self._client.get_or_create_collection(
                name="study_documents",
                metadata={"hnsw:space": "cosine"},
            )
            return self._collection
        except Exception as e:
            logger.error(f"ChromaDB initialization failed: {e}")
            return None

    def add_document_chunks(self, doc_id: int, user_id: int, chunks: list[str], subject: str = ""):
        """Embed and store document chunks."""
        embeddings = watsonx_service.get_embeddings()
        collection = self._get_collection()
        if not collection or not embeddings:
            logger.warning("Vector store or embeddings unavailable — skipping indexing")
            return False
        try:
            embed_vectors = embeddings.embed_documents(chunks)
            ids = [f"doc_{doc_id}_chunk_{i}" for i in range(len(chunks))]
            collection.add(
                embeddings=embed_vectors,
                documents=chunks,
                ids=ids,
                metadatas=[{"doc_id": doc_id, "user_id": user_id, "subject": subject, "chunk_idx": i} for i in range(len(chunks))],
            )
            return True
        except Exception as e:
            logger.error(f"Failed to add chunks to vector store: {e}")
            return False

    def retrieve_relevant(self, query: str, user_id: int, n_results: int = 5) -> list[str]:
        """Retrieve relevant chunks for a query using semantic search."""
        embeddings = watsonx_service.get_embeddings()
        collection = self._get_collection()
        if not collection or not embeddings:
            return []
        try:
            query_embedding = embeddings.embed_query(query)
            results = collection.query(
                query_embeddings=[query_embedding],
                n_results=n_results,
                where={"user_id": user_id},
            )
            return results.get("documents", [[]])[0]
        except Exception as e:
            logger.error(f"Vector retrieval failed: {e}")
            return []


document_processor = DocumentProcessor()
vector_store = VectorStoreService()
