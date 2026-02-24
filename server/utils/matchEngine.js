/**
 * Resume–Job Matching Engine
 * Uses keyword extraction and weighted scoring to generate match percentages.
 *
 * Weights:
 *   - Skills match:       50%
 *   - Requirements match: 30%
 *   - Description match:  20%
 */

// Common stop words to filter out
const STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'shall', 'can', 'need', 'dare', 'ought',
    'used', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'you', 'your',
    'he', 'him', 'his', 'she', 'her', 'it', 'its', 'they', 'them', 'their',
    'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those',
    'am', 'if', 'then', 'else', 'when', 'up', 'out', 'so', 'no', 'not',
    'only', 'very', 'just', 'about', 'also', 'into', 'over', 'after',
    'before', 'between', 'under', 'above', 'such', 'each', 'every',
    'all', 'any', 'few', 'more', 'most', 'other', 'some', 'than', 'too',
    'as', 'from', 'both', 'same', 'how', 'here', 'there', 'where',
    'work', 'working', 'worked', 'experience', 'experienced', 'year',
    'years', 'using', 'use', 'used', 'etc', 'including', 'include'
]);

/**
 * Extract meaningful keywords from text
 */
function extractKeywords(text) {
    if (!text || typeof text !== 'string') return [];

    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s\+\#\.]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 1 && !STOP_WORDS.has(word));
}

/**
 * Normalize a skill string for comparison
 */
function normalizeSkill(skill) {
    return skill.toLowerCase().trim().replace(/[.\s-]/g, '');
}

/**
 * Calculate percentage overlap between two keyword arrays
 */
function keywordOverlap(keywords1, keywords2) {
    if (keywords1.length === 0 || keywords2.length === 0) return 0;

    const set2 = new Set(keywords2);
    const matches = keywords1.filter(k => set2.has(k));
    return Math.min((matches.length / keywords2.length) * 100, 100);
}

/**
 * Calculate the match score between a resume and a job posting
 *
 * @param {Object} params
 * @param {string[]} params.candidateSkills  - Array of candidate's skills
 * @param {string}   params.resumeText       - Full resume text
 * @param {string[]} params.jobSkills        - Array of required job skills
 * @param {string[]} params.jobRequirements  - Array of job requirements
 * @param {string}   params.jobDescription   - Job description text
 *
 * @returns {Object} { totalScore, breakdown: { skillsScore, requirementsScore, descriptionScore } }
 */
function calculateMatchScore({ candidateSkills, resumeText, jobSkills, jobRequirements, jobDescription }) {
    // 1. Skills Match (50% weight)
    const normalizedCandidateSkills = candidateSkills.map(normalizeSkill);
    const normalizedJobSkills = jobSkills.map(normalizeSkill);

    let skillMatches = 0;
    const matchedSkills = [];
    const missingSkills = [];

    for (let i = 0; i < normalizedJobSkills.length; i++) {
        const jobSkill = normalizedJobSkills[i];
        const originalJobSkill = jobSkills[i];

        // Check direct match or if candidate skill contains the job skill
        const found = normalizedCandidateSkills.some(
            cs => cs === jobSkill || cs.includes(jobSkill) || jobSkill.includes(cs)
        );

        if (found) {
            skillMatches++;
            matchedSkills.push(originalJobSkill);
        } else {
            missingSkills.push(originalJobSkill);
        }
    }

    const skillsScore = normalizedJobSkills.length > 0
        ? (skillMatches / normalizedJobSkills.length) * 100
        : 0;

    // 2. Requirements Match (30% weight)
    const resumeKeywords = extractKeywords(resumeText);
    const requirementKeywords = jobRequirements.flatMap(req => extractKeywords(req));
    const requirementsScore = keywordOverlap(resumeKeywords, requirementKeywords);

    // 3. Description Match (20% weight)
    const descriptionKeywords = [...new Set(extractKeywords(jobDescription))]; // Unique description keywords
    const resumeKeywordsSet = new Set(resumeKeywords);

    // Find missing keywords from description that might be relevant
    const missingKeywords = descriptionKeywords
        .filter(k => !resumeKeywordsSet.has(k))
        .slice(0, 10); // Top 10 missing

    const descriptionScore = keywordOverlap(resumeKeywords, descriptionKeywords);

    // Weighted total
    const totalScore = Math.round(
        (skillsScore * 0.5) + (requirementsScore * 0.3) + (descriptionScore * 0.2)
    );

    return {
        totalScore: Math.min(totalScore, 100),
        breakdown: {
            skillsScore: Math.round(skillsScore),
            requirementsScore: Math.round(requirementsScore),
            descriptionScore: Math.round(descriptionScore)
        },
        feedback: {
            missingSkills,
            missingKeywords,
            matchedSkills
        }
    };
}

module.exports = { calculateMatchScore, extractKeywords };
