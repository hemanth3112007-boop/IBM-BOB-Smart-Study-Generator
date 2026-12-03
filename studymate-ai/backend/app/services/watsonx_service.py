"""IBM watsonx.ai service — wraps LangChain IBM integration with demo fallback."""
import logging
from typing import Optional
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class WatsonxService:
    """Service for IBM watsonx.ai language model interactions."""

    def __init__(self):
        self._llm = None
        self._embeddings = None
        self._initialized = False

    def _init(self):
        if self._initialized:
            return
        if settings.demo_mode:
            logger.info("⚠️  Demo mode active — IBM watsonx.ai credentials not configured.")
            self._initialized = True
            return
        try:
            from langchain_ibm import WatsonxLLM, WatsonxEmbeddings
            from ibm_watsonx_ai.foundation_models.utils.enums import EmbeddingTypes

            self._llm = WatsonxLLM(
                model_id=settings.WATSONX_MODEL_ID,
                url=settings.WATSONX_URL,
                apikey=settings.WATSONX_API_KEY,
                project_id=settings.WATSONX_PROJECT_ID,
                params={
                    "decoding_method": "greedy",
                    "max_new_tokens": 2048,
                    "min_new_tokens": 50,
                    "temperature": 0.7,
                    "top_k": 50,
                    "top_p": 1,
                    "stop_sequences": ["Human:", "User:"],
                },
            )

            self._embeddings = WatsonxEmbeddings(
                model_id=settings.WATSONX_EMBED_MODEL_ID,
                url=settings.WATSONX_URL,
                apikey=settings.WATSONX_API_KEY,
                project_id=settings.WATSONX_PROJECT_ID,
            )
            logger.info("✅ IBM watsonx.ai initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize IBM watsonx.ai: {e}")
        self._initialized = True

    async def generate(self, prompt: str, context: str = "") -> tuple[str, bool]:
        """
        Returns (response_text, is_demo).
        is_demo=True means the response is simulated, not from IBM AI.
        """
        self._init()
        if settings.demo_mode or self._llm is None:
            return await self._demo_generate(prompt, context), True

        try:
            full_prompt = self._build_prompt(prompt, context)
            response = self._llm.invoke(full_prompt)
            return response.strip(), False
        except Exception as e:
            logger.error(f"watsonx.ai generation error: {e}")
            return await self._demo_generate(prompt, context), True

    def get_embeddings(self):
        self._init()
        if settings.demo_mode or self._embeddings is None:
            return None
        return self._embeddings

    def _build_prompt(self, question: str, context: str = "") -> str:
        if context:
            return f"""You are a knowledgeable educational AI tutor. Answer the student's question clearly and accurately based on the provided context.

Context from study materials:
{context}

Student question: {question}

Provide a clear, structured answer. Include examples where helpful. If the answer requires formulas, present them clearly."""
        return f"""You are a knowledgeable educational AI tutor helping a student.

Student request: {question}

Provide a clear, accurate, well-structured educational response. Use markdown formatting for headings and lists."""

    async def _demo_generate(self, prompt: str, context: str = "") -> str:
        """Return a clearly-labelled simulated response for demo mode."""
        topic_hint = ""
        lp = prompt.lower()
        if "thermo" in lp or "carnot" in lp or "entropy" in lp:
            topic_hint = "thermodynamics"
        elif "organic" in lp or "reaction" in lp:
            topic_hint = "organic chemistry"
        elif "integrat" in lp or "calculus" in lp:
            topic_hint = "calculus"
        elif "data struct" in lp or "algorithm" in lp:
            topic_hint = "data structures"

        return f"""## AI Response (Demo Mode)

> ⚠️ **This is a simulated response.** Configure IBM watsonx.ai credentials to get real AI-generated answers.

Based on your question about **{topic_hint or 'the topic'}**, here is an educational overview:

### Key Concepts

This topic involves several fundamental principles that build upon each other. Understanding the foundation is essential before moving to complex applications.

### Core Explanation

The subject matter can be broken down into distinct components:

1. **Fundamental principles** — The basic laws and rules that govern this area of study
2. **Mathematical relationships** — How quantities relate to each other quantitatively  
3. **Practical applications** — Real-world scenarios where these concepts apply

### Study Recommendation

To master this topic:
- Review your uploaded study materials carefully
- Practice solving numerical problems
- Create flashcards for key formulas and definitions
- Take the practice quiz for this topic

> 📚 Configure your IBM watsonx.ai credentials in Settings to unlock real AI-powered responses grounded in your study materials.
"""


watsonx_service = WatsonxService()
