# Use this writing on your own website

## Available now: public JSON and Markdown

The public feed contains only published articles and permits cross-origin browser reads:

https://before-the-year-ends.nishiajmera21.chatgpt.site/api/content

```js
const response = await fetch('https://before-the-year-ends.nishiajmera21.chatgpt.site/api/content');
if (!response.ok) throw new Error('Content unavailable');
const { version, author, posts } = await response.json();
// Render post.title, post.date, and post.body. Treat the body as untrusted text/Markdown.
```

An article's Markdown is available at `/api/content?format=markdown&id=ARTICLE_ID`. Draft IDs return 404. The feed has a 30-second cache lifetime. Errors return 503 instead of a misleading empty collection.

## GitHub as the published content source

1. Sign into the writing room with the author account.
2. Expand **GitHub content**.
3. Create a fine-grained GitHub token for **NishiAjmera/before-the-year-ends only**, with **Contents: read and write**. Set an expiration you can maintain. No workflow, administration, or account permissions are needed.
4. Paste it into the password field and select **Connect GitHub**. Never put it in chat, source code, or browser storage.

The server validates the connection and imports existing published entries, leaving drafts private. It encrypts the credential using AES-GCM; the encryption key lives in the Sites runtime secret `CONTENT_ENCRYPTION_KEY`. The key and encrypted credential are not in Git. Keep the runtime key unchanged when republishing; changing it requires reconnecting.

Until connected, the live journal and feed continue using D1. After connecting, GitHub is the source of truth for published entries. D1 retains private drafts and backup copies. An inaccessible or expired GitHub connection produces a visible error rather than silently switching to stale database copies. Replace an expiring token with **Reconnect**.

Each publish atomically commits:

- `content/posts.json`: `{ "version": 1, "author": "Nishi Ajmera", "posts": [...] }`
- `content/posts/<id>.md`: UTF-8 Markdown with front matter

Each article has `id`, `title`, `date` (`YYYY-MM-DD` in the author's calendar), `body`, `status` (`published`), `createdAt`, and `updatedAt` (ISO timestamps). IDs and Markdown filenames stay stable when titles or dates change. Editing an article does not create another leaf.

Commits preserve other source files. Concurrent repository changes are rejected without force-pushing. Reload before retrying a conflicting save. Unpublishing removes the current article files from GitHub and preserves a private draft; Git history still contains earlier versions. Public Git is unsuitable for sensitive or revocable content.

## Connect your own website

Once GitHub is connected, your website can use either:

- The public feed above for runtime reads.
- `https://raw.githubusercontent.com/NishiAjmera/before-the-year-ends/main/content/posts.json` for a host-independent feed (GitHub caching may delay updates).
- A Git checkout at build time and your framework's Markdown collection loader over `content/posts/*.md`.

The Markdown front matter uses JSON-quoted strings, which are valid YAML. Paragraphs, `##` headings, and `>` blockquotes work in the current editor; another site can render these as standard Markdown. Sanitize Markdown HTML when rendering externally.

The JSON index is the authoritative list; keep it and the Markdown files consistent when editing directly in Git. Importing Markdown-only changes automatically is not supported. GitHub source commits do not automatically redeploy the Sites app.

## Moving the full application later

The content is portable independently of Sites. Moving the editor requires your own verified sign-in, private draft storage, and GitHub server credentials. Sites currently provides trusted identity headers and authentication routes. Do not trust caller-supplied identity headers on a different host.
