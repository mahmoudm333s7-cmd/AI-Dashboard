import asyncio
import sys
import os

# Add parent directory to path so app can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.career_agent import CareerAgentService
from app.schemas.career_schemas import ProfileArchitectOutput

async def test_anonymizer():
    print("Testing anonymizer...")
    text = "My name is John Doe, my email is john.doe@gmail.com and my phone is +1-555-123-4567. I live at 123 Tech Lane."
    clean = CareerAgentService.anonymize_text(text)
    print("Original:", text)
    print("Cleaned: ", clean)
    assert "[EMAIL_REDACTED]" in clean
    assert "[PHONE_REDACTED]" in clean
    print("Anonymizer test passed!\n")

async def test_mock_fallback_orchestration():
    print("Testing orchestrator with Mock fallback (No API keys)...")
    cv = "Experienced Software Engineer skilled in Python and FastAPI."
    # Run without JD (Supervisor optimization: skips ATS & gaps)
    result_no_jd = await CareerAgentService.orchestrate(cv_text=cv, jd_text=None)
    print("Result without JD (has_jd=False):")
    print(f" - Profile Summary: {result_no_jd.profile.summary}")
    print(f" - Achievements Count: {len(result_no_jd.profile.achievements)}")
    print(f" - Has ATS segment: {result_no_jd.ats is not None} (Expected: False)")
    print(f" - Has Skill Gap segment: {result_no_jd.skill_gap is not None} (Expected: False)")
    print(f" - Has Branding STAR achievements: {len(result_no_jd.branding.star_achievements)} (Expected: 1)")
    
    assert result_no_jd.has_jd is False
    assert result_no_jd.ats is None
    
    # Run with JD
    result_with_jd = await CareerAgentService.orchestrate(cv_text=cv, jd_text="Looking for a Python Developer with Redis knowledge")
    print("\nResult with JD (has_jd=True):")
    print(f" - ATS Score: {result_with_jd.ats.ats_score}")
    print(f" - Missing Skills: {result_with_jd.ats.skills_missing}")
    print(f" - Micro-learning path steps: {len(result_with_jd.skill_gap.micro_learning_path)}")
    
    assert result_with_jd.has_jd is True
    assert result_with_jd.ats is not None
    assert result_with_jd.skill_gap is not None
    print("Orchestrator validation passed!")

if __name__ == "__main__":
    asyncio.run(test_anonymizer())
    asyncio.run(test_mock_fallback_orchestration())
