// Cloudflare Pages：有人打開備用網址 gamebook-beast.pages.dev 時，自動轉到正式網址 gamebook-beast.com。
// 只轉這一個網址；PR 預覽網址（<分支>.gamebook-beast.pages.dev）照常可以看。
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === 'gamebook-beast.pages.dev') {
    url.hostname = 'gamebook-beast.com';
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
