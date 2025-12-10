const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function callGeminiAPI(prompt: string): Promise<string> {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
    throw new Error('Gemini API key not configured');
  }
  console.log(GEMINI_API_KEY)
  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

export async function parseResume(resumeText: string): Promise<any> {
  const prompt = `Parse the following resume and extract structured information. Return a JSON object with the following fields:
- summary: A brief professional summary
- skills: An array of technical and soft skills
- experience: An array of work experience objects with company, title, duration, and responsibilities
- education: An array of education objects with degree, institution, and year
- experience_years: Total years of professional experience as a number

Resume text:
${resumeText}

Return only valid JSON, no additional text.`;

  const response = await callGeminiAPI(prompt);
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(response);
  } catch (error) {
    console.error('Failed to parse Gemini response:', error);
    return {
      summary: resumeText.substring(0, 200),
      skills: [],
      experience: [],
      education: [],
      experience_years: 0,
    };
  }
}

export async function calculateJobMatch(
  resume: any,
  job: any
): Promise<{ score: number; analysis: any }> {
  const prompt = `Analyze how well this candidate matches the job requirements. Return a JSON object with:
- score: A number from 0-100 representing match quality
- strengths: An array of matching qualifications
- weaknesses: An array of missing qualifications
- overall: A brief overall assessment

Candidate Resume:
Skills: ${resume.skills?.join(', ') || 'None listed'}
Experience: ${resume.experience_years || 0} years
Education: ${resume.education || 'Not specified'}

Job Requirements:
Title: ${job.title}
Required Skills: ${job.required_skills?.join(', ') || 'None specified'}
Experience Required: ${job.experience_required || 0} years
Description: ${job.description}

Return only valid JSON, no additional text.`;

  const response = await callGeminiAPI(prompt);
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        score: Math.min(100, Math.max(0, parsed.score || 0)),
        analysis: parsed,
      };
    }
    return { score: 50, analysis: { overall: 'Analysis unavailable' } };
  } catch (error) {
    console.error('Failed to parse match analysis:', error);
    return { score: 50, analysis: { overall: 'Analysis unavailable' } };
  }
}

export async function rankResumes(
  resumes: any[],
  job: any
): Promise<Array<{ resume: any; score: number; analysis: any }>> {
  const rankings = await Promise.all(
    resumes.map(async (resume) => {
      const match = await calculateJobMatch(resume, job);
      return {
        resume,
        score: match.score,
        analysis: match.analysis,
      };
    })
  );

  return rankings.sort((a, b) => b.score - a.score);
}
