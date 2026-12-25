# Nazmus Sakib Sami, portfolio

Plain HTML, CSS and JavaScript, with one Vercel Function for the chatbot. No build step.

## Put it online with Vercel

1. Sign in at [vercel.com/new](https://vercel.com/new) with GitHub and import this repository.
2. Leave the framework preset on **Other** and the build settings empty, then press **Deploy**.

The chatbot works straight away with built-in answers made from `projects-data.js` and `profile-data.js`.

## Turn on AI answers (optional, paid)

1. Create an API key in the [Claude Console](https://platform.claude.com/) and set a monthly spend limit there.
2. In Vercel, open **Settings > Environment Variables** and add `ANTHROPIC_API_KEY`. Never put the key in a file in this repository.
3. Redeploy.

If the key is missing, or the AI can't be reached, the chatbot goes back to the built-in answers. The model and the limit of 12 questions per visitor in 10 minutes are set at the top of `api/chat.js`.

## Change the content

| What | Where |
|---|---|
| Projects | `projects-data.js`, with images in `assets/projects/<project-id>/` |
| Skills, certificates and chatbot facts | `profile-data.js` |
| Papers and education shown on the page | `index.html` (also update `profile-data.js` so the chatbot knows) |
| Email and links | the contact section of `index.html` |
| Built-in chatbot answers | `chat-answers.js` |
| Colors | the variables at the top of `style.css` |

The Hotel Management System has no screenshot yet: add one to its folder and set `cover` in `projects-data.js`.

## Test

`npm install`, then `npm test`. To run the site with the chatbot locally, use `npx vercel dev`.
