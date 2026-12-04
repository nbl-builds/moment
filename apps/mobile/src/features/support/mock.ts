// MOCK: feedback screenshots. Support messages have no attachments yet; the
// picked image stays on the phone. Wire with a private `support-attachments`
// bucket and keep the signature. See docs/ROADMAP.md "To wire after UI".

export async function uploadFeedbackScreenshot(uri: string): Promise<{ path: string }> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { path: `mock/${uri.split('/').pop() ?? 'screenshot.jpg'}` };
}
