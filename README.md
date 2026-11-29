# TestDeck (v0.1): open-source manual test case management

React + Tailwind (client) · Express (server) · PostgreSQL + pgAdmin (database)

## Run it
Needs Node 20+ and Docker.

    docker compose up -d                       # Postgres and pgAdmin
    cd server && npm install && npm start      # terminal 1 (creates the tables)
    cd client && npm install && npm run dev    # terminal 2, open http://localhost:5173

Sample data (optional, after the server has started once, from the project root):

    docker compose exec -T db psql -U testdeck -d testdeck < db/seed.sql

PowerShell: `Get-Content db/seed.sql | docker compose exec -T db psql -U testdeck -d testdeck`

pgAdmin: http://localhost:5050 (admin@example.com / admin). Register a server with
host `db`, port 5432, user and password `testdeck`.

Without Docker: create a database, set `DATABASE_URL`, and start the server.

## Features
- Test case grid: search, filter, add by grid row or pop-up, Save and Add
- Steps (page + action), expected result, attachments, pasted screenshots
- Sprints of up to 5 test cases, numbered execution cycles, derived cycle status
- Manual execution: Start / Pass / Fail / Blocked, notes, evidence files
- Dashboard graphs and runtime monitoring

## Limits of v0.1
- No login or roles. It listens on localhost only; add authentication before sharing it.
- Change the default passwords before any real use.
- A test case used in a sprint cannot be deleted (this protects history).
- Past results show the test case's current text, not the text at the time of the run.
- Files of deleted test cases or results stay in server/uploads.
