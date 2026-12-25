import type { AppId } from "./apps";

type CaseStudy = {
  intro: string;
  steps: { title: string; body: string }[];
  stepsHeading: string;
  decisions: { title: string; body: string }[];
  limits: string[];
  files: { path: string; what: string }[];
};

export const CASE_STUDIES: Record<AppId, CaseStudy> = {
  updraft: {
    intro:
      "Updraft sells kites, and kites only fly in certain winds. So the shop starts with a wind slider instead of a category list. Behind it is an ordinary store: product pages, a cart, live stock and a checkout. The interesting part is what happens when you press the button.",
    stepsHeading: "What one checkout does",
    steps: [
      { title: "Claims the order", body: "The form carries an id made when the page was rendered. Inserting an order with an id that already exists does nothing and returns the first order, so a double click buys once." },
      { title: "Takes the stock", body: "One UPDATE both checks that enough is left and subtracts it. If two people want the last kite, one of them gets it and the other is told it has sold out." },
      { title: "Prices the lines", body: "Prices are read from the database. The browser only says which product and how many." },
      { title: "Files a restock card", body: "If stock has reached the reorder point, a card goes on the Groundcrew board. A partial unique index allows one open card per product." },
      { title: "Commits all of it", body: "Every step is in one transaction. If the third item in a cart is sold out, the first two go back on the shelf." },
    ],
    decisions: [
      { title: "Everyone gets their own shop", body: "A cookie holds a random id, and stock, carts, orders and cards all belong to it. Nobody has to sign up to try things, and nobody sees what another visitor typed. Workspaces that have been idle for a week are deleted when a new visitor arrives, which avoids a scheduled job." },
      { title: "The catalogue is code", body: "Fourteen products do not need an admin screen. Keeping them in a typed file means product pages are prerendered, and only stock and the cart are fetched per visit. The seed script copies the same file into Postgres for the joins." },
      { title: "Kites are drawn, not photographed", body: "Each product is an SVG built from a shape and three sail colours. There are no images to load, and a new colourway is one line." },
    ],
    limits: [
      "Checkout stops at a test order. Taking payment would mean creating the order as pending, handing off to a provider such as Stripe, and confirming from its webhook.",
      "Stock is taken at checkout, not when something goes in the cart. That suits a small shop. A ticket sale would need timed reservations.",
    ],
    files: [
      { path: "src/features/store/orders.ts", what: "The checkout transaction" },
      { path: "tests/orders.test.ts", what: "Races, double submits and rollbacks" },
      { path: "src/components/kite-art.tsx", what: "The kite drawings" },
    ],
  },
  windsock: {
    intro:
      "Windsock shows how the shop is doing: totals against the period before, a trend, breakdowns and the orders themselves. Beside it is an analyst. Ask it something in plain English and it looks up the answer, shows the query it ran and draws the result.",
    stepsHeading: "From a question to a number",
    steps: [
      { title: "The question goes to Claude with one tool", body: "The tool is called query_sales. It takes a measure, a grouping, a date range and filters, and nothing else." },
      { title: "The request is validated", body: "The same Zod schema describes the tool to the model and checks what comes back. An invalid query is returned to the model as an error, so it can correct itself." },
      { title: "One function writes the SQL", body: "The dashboard's own charts go through this function too, so the analyst and the page cannot disagree about what revenue means." },
      { title: "The result streams to the page", body: "Charts appear as each query finishes and text follows as it is written, sent as one JSON object per line." },
    ],
    decisions: [
      { title: "Typed queries instead of generated SQL", body: "Letting a model write SQL would answer more questions. It would also mean trusting it with every table, and with the filter that keeps visitors apart. A small vocabulary covers what a shop owner asks, and each answer can be checked by reading one line." },
      { title: "It works without a model", body: "With no API key, a keyword parser produces the same query type. That keeps the demo free to run, and gives the evals a baseline: the test suite records which questions keywords get right and which ones need a model." },
      { title: "The bill has a ceiling", body: "Questions are counted before the model is called, with a daily limit per visitor and one for the whole site. A chat ends after twelve questions instead of growing without end." },
      { title: "Part of a day is compared with part of a day", body: "At noon, today always looks worse than a full yesterday. The earlier period is cut off at the same time of day, and if the records do not reach back far enough, no comparison is shown." },
    ],
    limits: [
      "Every chart is a fresh query. That is fast at this size. With millions of orders, daily totals would move to a summary table.",
      "The analyst can say what changed but not why. The data has no weather, advertising or footfall in it, and the prompt tells it to say so.",
    ],
    files: [
      { path: "src/features/metrics/query.ts", what: "The only place that turns a spec into SQL" },
      { path: "src/features/analyst/claude.ts", what: "The prompt, the tool and the streaming loop" },
      { path: "src/features/analyst/evals.ts", what: "Questions with the query each should produce" },
    ],
  },
  groundcrew: {
    intro:
      "Groundcrew is the board where the shop keeps track of work. You can drag cards with a mouse, a finger or the keyboard. Some cards are written by the store itself, and finishing one of those has a real effect: the delivery is received and the kites go back on sale.",
    stepsHeading: "What happens when you drop a card",
    steps: [
      { title: "The board updates first", body: "The card stays where you let go of it. The change is saved in the background, and if saving fails the card goes back and you are told." },
      { title: "The browser says what it meant", body: "It sends which card, which column and which card now comes next. It does not send positions, because the server may have newer ones." },
      { title: "One row changes", body: "Order is stored as a number, and a moved card gets a value halfway between its neighbours. When two neighbours get too close to split, the column is renumbered." },
      { title: "A finished restock is received once", body: "Moving a restock card to Done adds the stock and stamps the card in the same transaction. Dragging it out and back in does nothing more." },
    ],
    decisions: [
      { title: "The keyboard is a first-class way to move cards", body: "Space picks a card up, the arrow keys move it, and each step is announced to screen readers. The card's own form also has a column field, for anyone who would sooner not drag at all." },
      { title: "A card is more than a label", body: "It would have been simpler to keep the board separate from stock. Tying the two together makes the board the place where work happens, and it raises the question worth solving: how to make sure a delivery is never counted twice." },
    ],
    limits: [
      "Two people on one board would not see each other's moves until they reload. Postgres LISTEN/NOTIFY with server-sent events would be the next step.",
      "Moving a card locks that board's cards for a moment. That is fine for a team, and would need rethinking for thousands of cards.",
    ],
    files: [
      { path: "src/features/board/board.ts", what: "Moves, renumbering and receiving stock" },
      { path: "src/features/board/board-view.tsx", what: "Drag and drop, and optimistic updates" },
      { path: "tests/board.test.ts", what: "Ordering, and boards kept apart" },
    ],
  },
};
