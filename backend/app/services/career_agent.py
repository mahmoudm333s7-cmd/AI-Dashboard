import re
import json
import httpx
import logging
from typing import Dict, Any, Optional, Tuple, List
from app.core.config import settings
from app.schemas.career_schemas import (
    ProfileArchitectOutput,
    ATSAnalystOutput,
    SkillGapOutput,
    BrandingCoachOutput,
    CareerAnalysisResponse
)

logger = logging.getLogger(__name__)

class CareerAgentService:
    @staticmethod
    def anonymize_text(text: str) -> str:
        """Redacts phone numbers, emails, and candidate name indicators for privacy."""
        if not text:
            return ""
        # Redact emails
        email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
        text = re.sub(email_pattern, "[EMAIL_REDACTED]", text)
        
        # Redact phone numbers (covers international, spaces, dashes, brackets)
        phone_pattern = r'\+?\d[\d\-\s\(\)]{7,14}\d'
        text = re.sub(phone_pattern, "[PHONE_REDACTED]", text)
        
        # Redact standard headers
        text = re.sub(r'(?i)(name|fullname|الاسم|الهاتف|الجوال):\s*[^\n]+', r'\1: [REDACTED]', text)
        return text

    @staticmethod
    async def call_gemini_with_retry(prompt: str, schema_class: Any, retries: int = 2) -> Any:
        """Calls Gemini API with strict JSON response and Pydantic validation retry loop."""
        api_key = settings.GEMINI_API_KEY
        if not api_key:
            raise ValueError("GEMINI_API_KEY is not configured.")

        model = "gemini-1.5-pro"  # Use pro for complex multi-agent JSON parsing
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        
        current_prompt = prompt
        last_error = None
        last_raw_response = None

        for attempt in range(retries + 1):
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.post(
                        url,
                        json={
                            "contents": [{"parts": [{"text": current_prompt}]}],
                            "generationConfig": {
                                "responseMimeType": "application/json",
                                "temperature": 0.2
                            }
                        },
                        timeout=45.0
                    )
                    
                    if response.status_code != 200:
                        raise Exception(f"Gemini API returned status {response.status_code}: {response.text}")
                    
                    data = response.json()
                    raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                    last_raw_response = raw_text
                    
                    # Attempt to parse json
                    parsed_json = json.loads(raw_text)
                    
                    # Validate schema
                    validated_object = schema_class(**parsed_json)
                    return validated_object
                    
            except Exception as e:
                last_error = str(e)
                logger.warning(f"Validation attempt {attempt + 1} failed: {last_error}")
                if attempt < retries:
                    # Construct repair prompt
                    current_prompt = (
                        f"{prompt}\n\n"
                        f"YOUR PREVIOUS RESPONSE HAD VALIDATION ERRORS:\n"
                        f"Response: {last_raw_response}\n"
                        f"Validation Error: {last_error}\n\n"
                        f"Please correct the JSON format and structure to match the schema exactly."
                    )
                else:
                    break

        raise Exception(f"Failed to generate valid schema after {retries} retries. Error: {last_error}. Raw response: {last_raw_response}")

    @staticmethod
    async def run_profile_architect(cv_text: str) -> ProfileArchitectOutput:
        """Agent 1: Extracts structured entities from CV text."""
        if not settings.GEMINI_API_KEY:
            # Fallback mock data
            return ProfileArchitectOutput(
                skills=["FastAPI", "Python", "React", "Next.js", "Docker", "PostgreSQL", "Tailwind CSS", "TypeScript"],
                roles=["Software Engineer", "Frontend Developer Intern"],
                achievements=[
                    "Reduced page load time by 40% using Next.js Server Components.",
                    "Designed and implemented 15+ microservices with FastAPI.",
                    "Automated deployment workflows via GitHub Actions."
                ],
                summary="Dynamic Software Engineer with 3+ years of experience specializing in full-stack web applications and API optimization."
            )
            
        prompt = (
            "You are the Profile Architect Agent. Analyze the following CV and extract "
            "all skills, chronological job roles/titles, key achievements (especially those with metrics), "
            "and a professional executive summary. Output MUST be valid JSON matching the following structure:\n"
            "{\n"
            "  \"skills\": [\"skill1\", \"skill2\"],\n"
            "  \"roles\": [\"role1\", \"role2\"],\n"
            "  \"achievements\": [\"achievement1\", \"achievement2\"],\n"
            "  \"summary\": \"Executive summary text\"\n"
            "}\n\n"
            f"CV Text:\n{cv_text}"
        )
        return await CareerAgentService.call_gemini_with_retry(prompt, ProfileArchitectOutput)

    @staticmethod
    async def run_ats_analyst(profile: ProfileArchitectOutput, jd_text: str) -> ATSAnalystOutput:
        """Agent 2: Compares profile with JD, outputs ATS score and adjustments."""
        if not settings.GEMINI_API_KEY:
            return ATSAnalystOutput(
                ats_score=78,
                skills_match=["FastAPI", "Python", "PostgreSQL", "TypeScript"],
                skills_missing=["GraphQL", "Redis", "AWS CloudFormation"],
                formatting_feedback=[
                    "Use bullet points for lists to ensure high ATS scannability.",
                    "Ensure sections are clearly separated with standard headings (e.g. Work Experience, Education)."
                ],
                star_methodology_feedback=[
                    "Your achievement 'Automated deployment workflows' lacks a clear result. Rewrite showing the percentage time saved."
                ],
                overall_suggestions=[
                    "Integrate Redis into your skills section as it is heavily emphasized in the JD.",
                    "Convert technical accomplishments into the STAR methodology format."
                ]
            )

        prompt = (
            "You are the ATS & Fit Analyst Agent. Compare the candidate's Profile with the Job Description (JD).\n"
            "Compute an ATS score (0-100), identify matched skills, missing skills, formatting issues, "
            "usage of STAR methodology, and give detailed overall suggestions. Output MUST be valid JSON matching:\n"
            "{\n"
            "  \"ats_score\": 75,\n"
            "  \"skills_match\": [\"skill1\"],\n"
            "  \"skills_missing\": [\"skill2\"],\n"
            "  \"formatting_feedback\": [\"feedback1\"],\n"
            "  \"star_methodology_feedback\": [\"feedback2\"],\n"
            "  \"overall_suggestions\": [\"suggestion1\"]\n"
            "}\n\n"
            f"Candidate Profile:\n{profile.json()}\n\n"
            f"Job Description (JD):\n{jd_text}"
        )
        return await CareerAgentService.call_gemini_with_retry(prompt, ATSAnalystOutput)

    @staticmethod
    async def run_skill_gap_scout(profile: ProfileArchitectOutput, missing_skills: list) -> SkillGapOutput:
        """Agent 3: Recommends micro-learning paths for gaps."""
        if not settings.GEMINI_API_KEY or not missing_skills:
            return SkillGapOutput(
                gap_skills=missing_skills or ["Redis", "GraphQL"],
                micro_learning_path=[
                    {
                        "topic": "Redis Fundamentals",
                        "resource_type": "Course / Tutorial",
                        "estimated_time": "3 hours",
                        "description": "Learn Redis caching, data structures, and FastAPI integration."
                    },
                    {
                        "topic": "GraphQL API Design",
                        "resource_type": "Article & Practical Project",
                        "estimated_time": "1 day",
                        "description": "Build a GraphQL server with Python Strawberry and connect it to a frontend client."
                    }
                ]
            )

        prompt = (
            "You are the Skill Gap Scout Agent. Based on the candidate's profile and missing skills, "
            "create a highly actionable micro-learning plan. List each gap skill and steps to master them. "
            "Output MUST be valid JSON matching:\n"
            "{\n"
            "  \"gap_skills\": [\"skill1\"],\n"
            "  \"micro_learning_path\": [\n"
            "    {\n"
            "      \"topic\": \"Topic Name\",\n"
            "      \"resource_type\": \"Course/Article/Project\",\n"
            "      \"estimated_time\": \"Time description\",\n"
            "      \"description\": \"Detailed description of steps\"\n"
            "    }\n"
            "  ]\n"
            "}\n\n"
            f"Candidate Profile:\n{profile.json()}\n\n"
            f"Missing Skills:\n{json.dumps(missing_skills)}"
        )
        return await CareerAgentService.call_gemini_with_retry(prompt, SkillGapOutput)

    @staticmethod
    async def run_branding_coach(profile: ProfileArchitectOutput) -> BrandingCoachOutput:
        """Agent 4: Re-writes key accomplishments to STAR format."""
        if not settings.GEMINI_API_KEY:
            return BrandingCoachOutput(
                star_achievements=[
                    {
                        "original": "Automated deployment workflows via GitHub Actions.",
                        "star_version": "Situation: Deployment process was slow and prone to errors. Task: Automate the delivery pipeline. Action: Built a customized GitHub Actions workflow running tests and deploying on merge. Result: Reduced deployment time by 60% and eliminated manual release errors."
                    }
                ]
            )

        prompt = (
            "You are the Branding Coach Agent. Take the candidate's achievements and rewrite them "
            "using the STAR (Situation, Task, Action, Result) methodology to appeal to technical recruiters. "
            "Output MUST be valid JSON matching:\n"
            "{\n"
            "  \"star_achievements\": [\n"
            "    {\n"
            "      \"original\": \"Original CV description line\",\n"
            "      \"star_version\": \"Detailed STAR rewrite\"\n"
            "    }\n"
            "  ]\n"
            "}\n\n"
            f"Candidate Profile Achievements:\n{json.dumps(profile.achievements)}"
        )
        return await CareerAgentService.call_gemini_with_retry(prompt, BrandingCoachOutput)

    @staticmethod
    async def orchestrate(cv_text: str, jd_text: Optional[str] = None, progress_callback: Optional[Any] = None) -> CareerAnalysisResponse:
        """Supervisor logic: Coordinates active states, routes and collects analysis."""
        has_jd = bool(jd_text and jd_text.strip())
        
        # Step 0: Anonymize
        if progress_callback:
            await progress_callback(10)
        clean_cv = CareerAgentService.anonymize_text(cv_text)
        
        # Step 1: Profile Architect
        if progress_callback:
            await progress_callback(30)
        profile = await CareerAgentService.run_profile_architect(clean_cv)
        
        ats = None
        skill_gap = None
        branding = None
        
        if has_jd:
            # Step 2: ATS & Fit Analyst
            if progress_callback:
                await progress_callback(60)
            ats = await CareerAgentService.run_ats_analyst(profile, jd_text)
            
            # Step 3: Skill Gap Scout
            if progress_callback:
                await progress_callback(80)
            skill_gap = await CareerAgentService.run_skill_gap_scout(profile, ats.skills_missing)
        else:
            if progress_callback:
                await progress_callback(60)
            # Route skip: No ATS/SkillGap analysis when JD is empty
            logger.info("Supervisor routed: Skipped ATS and Skill Gap analysis due to missing JD.")
        
        # Step 4: Branding Coach
        if progress_callback:
            await progress_callback(95)
        branding = await CareerAgentService.run_branding_coach(profile)
        
        if progress_callback:
            await progress_callback(100)
            
        return CareerAnalysisResponse(
            profile=profile,
            ats=ats,
            skill_gap=skill_gap,
            branding=branding,
            has_jd=has_jd
        )
