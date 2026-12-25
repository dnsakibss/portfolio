# Nazmus Sakib Sami, portfolio

Plain HTML, CSS and JavaScript, with one Vercel Function for the chatbot. No build step.

## Put it online with Vercel

1. Sign in at [vercel.com/new](https://vercel.com/new) with GitHub and import this repository.
2. Leave the framework preset on **Other** and the build settings empty, then press **Deploy**.

The chatbot works straight away with built-in answers made from `projects-data.js` and `profile-data.js`.

## Turn on free AI answers

The AI runs on [Groq](https://console.groq.com/)'s free plan, which needs no card.

1. Create a free account and an API key at [console.groq.com/keys](https://console.groq.com/keys).
2. In Vercel, open **Settings > Environment Variables** and add it as `GROQ_API_KEY`. Never put the key in a file in this repository.
3. Redeploy.

In December 2026 the free plan allowed 100 questions a day and 10 a minute. When it runs out, or no key is set, the chatbot uses its built-in answers. The model and the limit of 8 questions per visitor in 10 minutes are set at the top of `api/chat.js`.

## Change the content

| What | Where |
|---|---|
| Projects | `projects-data.js`, with images in `assets/projects/<project-id>/` |
| Skills, certificates and chatbot facts | `profile-data.js` |
| Papers and education shown on the page | `index.html` (also update `profile-data.js` so the chatbot knows) |
| Email and links | the contact section of `index.html` |
| Built-in chatbot answers | `chat-answers.js` |
| Colors | the variables at the top of `style.css`: dark theme first, then light |

The Hotel Management System has no screenshot yet: add one to its folder and set `cover` in `projects-data.js`.

## Test

Run `npm test`. To run the site with the chatbot locally, use `npx vercel dev`.
