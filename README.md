# UniMeet

Book a meeting with university staff online.
SOFE514 Web Technologies and Services, Group 5: Alireza Heidary and Naveed Hasan Khan.

## Run the app

You need Node.js.

```
npm install
npm run dev
```

Open http://localhost:3000

`npm run dev` restarts the server when you change a JavaScript file. `npm start` runs it without restarting.

## Run the tests

The tests use their own temporary database.

```
npm run test:overbooking
npm run test:load
```

The load test takes about 2 minutes.

## Folders

- `app.js`: starts the server
- `db.js`: opens the database and creates the tables
- `middleware/`: checks the role (student or staff)
- `routes/`: one file for each group of pages
- `views/`: EJS pages (`partials/` has the shared header with the CSS, and the footer)
- `public/`: images
- `tests/`: load test and overbooking test
