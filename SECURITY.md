# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |
| < 0.1 | No |

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub: **Security > Report a vulnerability** on https://github.com/yashkkapilesh/pm-interview-gym (private vulnerability reporting). Do not open a public issue.

We aim to acknowledge reports within **3 business days**, give an initial assessment within **7 days**, and ship a fix for confirmed high-severity issues within **30 days**. We credit reporters in the release notes unless they prefer otherwise.

## Scope

In scope: the CLI, the question and answer parsers, the scoring rounds, all renderers (HTML, SVG, Markdown, terminal), the web app in `web/` including voice mode, the local server (`pm-interview-gym web`) and the optional LLM client.

Out of scope: vulnerabilities in browsers' speech services or third-party LLM providers, and issues that need an attacker to already control your machine.

## Threat model (local-first)

- **Input is untrusted.** Answer and question files are capped at 2 MB (answers at 100,000 characters). Parsing uses simple linear regexes; control characters are stripped. No `eval`, no dynamic code, no shell.
- **Output is escaped.** Every answer- or question-derived string is escaped in HTML and SVG; the HTML report has `default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:` and no scripts. Markdown output escapes HTML and table syntax.
- **Web app.** Static files, strict CSP (`script-src 'self'; connect-src 'none'`), no storage, DOM built with `textContent`; the scorecard SVG comes from the escaping renderer and is parsed as XML. Voice mode uses the browser's Web Speech API; some browsers send audio to the browser maker's speech service, which the app says on screen. `pm-interview-gym web` binds to 127.0.0.1, serves only `web/` and `src/`, and rejects path traversal, including URL-encoded `..%2f`, by checking the resolved path.
- **Network.** None by default. `--llm` is opt-in, prints how much is sent and where before sending, requires HTTPS for remote providers (plain HTTP only for localhost) and times out after 60 seconds. The prompt fences your answer and tells the model to ignore instructions inside it. API keys come from environment variables only and are never written to disk or logs.
