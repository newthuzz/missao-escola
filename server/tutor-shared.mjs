export const MODEL = 'gpt-5-mini';

// Attach only to the latest user turn, never to history or a summary request.
export function withQuestionImage(messages,url,provider) {
  const index=messages.findLastIndex(m=>m.role==='user');
  return messages.map((m,i)=>i!==index?m:{...m,content:provider==='groq'
    ?[{type:'text',text:m.content},{type:'image_url',image_url:{url}}]
    :[{type:'input_text',text:m.content},{type:'input_image',image_url:url}]});
}

export class TutorError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
