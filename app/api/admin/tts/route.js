import { adminOnly, no } from '../../../../lib/server.js';
const V = ['mr-IN-AarohiNeural', 'mr-IN-ManoharNeural'], esc = s => s.replace(/[<>&'"]/g, c => `&#${c.charCodeAt(0)};`);
// एका वेळी एक वाक्यांश. परत: 16 kHz, 16-bit, mono PCM
export async function POST(req) {
  if (!await adminOnly(req)) return no('परवानगी नाही.', 403);
  const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION; if (!key || !region) return no('Azure Speech ची किल्ली जोडलेली नाही. तोपर्यंत ध्वनिफीत अपलोड करा.', 503);
  const { text, rate, voice } = await req.json(); if (typeof text !== 'string' || !text || text.length > 400) return no('मजकूर योग्य नाही.');
  const pct = Math.round((Math.min(2, Math.max(.5, +rate || 1)) - 1) * 100);
  const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'raw-16khz-16bit-mono-pcm', 'User-Agent': 'chetan-typing-institute' }, body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="mr-IN"><voice name="${V.includes(voice) ? voice : V[0]}"><prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${esc(text)}</prosody></voice></speak>` });
  return r.ok ? new Response(await r.arrayBuffer(), { headers: { 'content-type': 'application/octet-stream' } }) : no(`आवाज सेवेकडून उत्तर मिळाले नाही (${r.status}).`, 502);
}
