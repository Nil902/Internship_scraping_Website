import hashlib
import re

ALLOWED_KEYWORDS = [
    "intern", "internship", "trainee", "apprentice",
    "practicum", "student", "fellowship", "volunteer",
    "កូនជាង", "កម្មសិក្សា"
]

EXCLUDE_KEYWORD = [
    "senior", "manager", "director", "head of",
    "team lead", "supervisor", "5+ year", "10+ year", "vp"
]

def is_internship_listing(title: str, description: str = "") -> bool:
    """
    Return True ONLY if the post is a legitimate internship
    """
    combined_text = f"{title} {description}".lower()

    for bad_word in EXCLUDE_KEYWORD:
        if re.search(r'\b' + re.escape(bad_word) + r'\b', combined_text):
            return False

    for good_word in ALLOWED_KEYWORDS:
        if re.search(r'\b' + re.escape(good_word) + r'\b', combined_text):
            return True
            
    return False

def extract_salary(text: str) -> str:
    """Extracts salary/stipend from text if mentioned, otherwise returns None."""
    if not text:
        return None
    # 1. Dollar amounts like $150 - $250 / month or $200 / mo or $100-$200
    dollar_match = re.search(r'(\$\s*\d+(?:\s*-\s*\$?\d+)?(?:\s*/\s*(?:month|mo|mth|m))?)', text, re.IGNORECASE)
    if dollar_match:
        val = dollar_match.group(1).strip()
        if not any(u in val.lower() for u in ['/mo', '/month', 'month']):
            val += ' / mo'
        return val
        
    # 2. Amounts like 150$ - 250$
    rev_dollar_match = re.search(r'(\d+(?:\s*-\s*\d+)?\s*\$)', text)
    if rev_dollar_match:
        return rev_dollar_match.group(1).strip() + ' / mo'

    # 3. Explicit keywords
    lower = text.lower()
    if 'unpaid' in lower:
        return 'Unpaid'
    if 'negotiable' in lower:
        return 'Negotiable'
    if 'competitive' in lower:
        return 'Competitive'
        
    return None

def extract_duration(text: str) -> str:
    """Extracts internship duration from text if mentioned, otherwise returns None."""
    if not text:
        return None
    duration_match = re.search(r'(\b\d+\s*(?:to|-)\s*\d+\s*(?:months?|weeks?)\b|\b\d+\s*(?:months?|weeks?)\b|\b\d+\s*ខែ\b)', text, re.IGNORECASE)
    if duration_match:
        return duration_match.group(1).strip().title()
    return None

def extract_location(text: str) -> str:
    """Detects Cambodian city or remote location from text."""
    if not text:
        return "Phnom Penh"
    lower = text.lower()
    if 'remote' in lower or 'work from home' in lower or 'online' in lower:
        return "Remote"
    if 'siem reap' in lower:
        return "Siem Reap"
    if 'battambang' in lower:
        return "Battambang"
    if 'kampot' in lower:
        return "Kampot"
    if 'kandal' in lower:
        return "Kandal"
    if 'phnom penh' in lower:
        return "Phnom Penh"
    return "Phnom Penh"

def extract_field(title: str, text: str = "") -> str:
    """Classifies job into standardized career fields using word-boundary matching."""
    combined = f"{title} {text}".lower()

    # 1. Healthcare & Pharmacy
    if re.search(r'\b(pharmacy|pharmacist|nursing|nurse|medical|healthcare|hospital|clinic|doctor|biomedical)\b', combined):
        return "Healthcare"

    # 2. NGO, Non-Profit & Social Development
    if re.search(r'\b(unicef|undp|actionaid|ngo|non-profit|volunteer|united nations|social policy|humanitarian|community development|advocacy|livelihood|alumni association)\b', combined):
        return "NGO & Non-Profit"

    # 3. Legal & Law
    if re.search(r'\b(legal|law|lawyer|compliance|contracts|attorney|paralegal)\b', combined):
        return "Legal"

    # 4. Design & Multimedia
    if re.search(r'\b(design|designer|graphic|figma|\bui\b|\bux\b|photoshop|illustrator|video editor|videography|creative|animation|multimedia)\b', combined):
        return "Design"

    # 5. Marketing & Communications
    if re.search(r'\b(marketing|social media|content creator|copywriter|digital marketing|communications|\bpr\b|public relations|branding|advertising|media)\b', combined):
        return "Marketing"

    # 6. Computer Science & IT (must use whole-word matching to avoid false positives like 'united', 'recruitment')
    if re.search(r'\b(developer|software|frontend|backend|fullstack|web dev|react|python|flutter|coding|\bit\b|\bai\b|machine learning|data science|cybersecurity|database|qa engineer|it support)\b', combined):
        return "Computer Science"

    # 7. Business, Finance & Banking
    if re.search(r'\b(finance|banking|accounting|accountant|audit|procurement|asset management|credit|tax|sales|business development|human resources|\bhr\b|supply chain|real estate|commercial)\b', combined):
        return "Business"

    return "General"

def extract_smart_title_and_company(text: str, default_channel: str = "") -> tuple[str, str]:
    """Extracts a clean, descriptive role title and company name from Telegram or Web text."""
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    if not lines:
        return "Internship Opportunity", default_channel.title()

    # Company detection
    company = default_channel.replace("_", " ").title()
    for line in lines[:8]:
        clean_line = re.sub(r'[*_#]', '', line).strip()
        if re.search(r'\b(at|with)\s+([A-Z][A-Za-z0-9\s&]{2,30})\b', clean_line):
            match = re.search(r'\b(?:at|with)\s+([A-Z][A-Za-z0-9\s&]{2,30})', clean_line)
            if match and len(match.group(1).strip()) > 2:
                company = match.group(1).strip()
                break
        elif any(k in clean_line.lower() for k in ["company:", "organization:", "employer:"]):
            parts = clean_line.split(":", 1)
            if len(parts) > 1 and len(parts[1].strip()) > 2:
                company = parts[1].strip()
                break

    # Specific role title pattern (e.g. "**Real Estate Product Marketing Intern**" or "Hiring a Communications Assistant Intern")
    role_match = re.search(r'([A-Za-z0-9\s&/,-]{3,50}\s*(?:Internship|Intern|Trainee|Volunteer|Assistant|Program|Fellow))', text, re.IGNORECASE)
    if role_match:
        extracted = role_match.group(1).strip()
        # Clean markdown asterisks or brackets
        extracted = re.sub(r'[*_#\[\]]', '', extracted).strip()
        if len(extracted) > 5 and not extracted.lower().startswith('internship opportunity') and not extracted.lower().startswith('volunteer opportunity'):
            return extracted.title(), company

    # Fallback to first non-generic line
    for line in lines[:4]:
        clean = re.sub(r'[*_#\[\]]', '', line).strip()
        if len(clean) > 8 and not clean.lower().startswith('internship') and not clean.lower().startswith('volunteer') and not clean.startswith('http'):
            return clean[:70].title(), company

    return f"{company} Internship Opportunity", company

def generate_content_hash(company: str, title: str, description: str) -> str:
    """Create a unique fingerprint for each post so we never save duplicate jobs."""
    raw = f"{company.strip().lower()}_{title.strip().lower()}_{(description or '')[:100].strip().lower()}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()