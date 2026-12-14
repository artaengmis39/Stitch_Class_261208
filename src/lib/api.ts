const CHATBOT_API_URL = 'https://bobbed-anthill-bakery.ngrok-free.dev/mentor/chat';

interface ChatbotApiResponse {
  answer?: unknown;
  error?: string;
  detail?: string;
}

export async function sendChatQuestion(question: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(CHATBOT_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify({
        session_id: 'student_1',
        question,
      }),
    });
  } catch (err) {
    const reason = err instanceof Error && err.message ? err.message : '네트워크 연결 실패';
    throw new Error(`서버와 통신할 수 없습니다. (${reason})`);
  }

  const rawText = await res.text().catch(() => '');
  let data: ChatbotApiResponse = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText) as ChatbotApiResponse;
    } catch {
      if (!res.ok) {
        throw new Error(`서버 응답 오류 (HTTP ${res.status}): ${rawText.slice(0, 120)}`);
      }
      throw new Error('서버 응답이 올바른 JSON 형식이 아닙니다.');
    }
  }

  if (!res.ok) {
    const detail = data.error || data.detail || res.statusText || '';
    throw new Error(`서버 응답 오류 (HTTP ${res.status}${detail ? `: ${detail}` : ''})`);
  }

  if (typeof data.answer !== 'string' || !data.answer.trim()) {
    throw new Error('서버 응답에 answer 필드가 비어 있거나 누락되었습니다.');
  }

  return data.answer;
}
