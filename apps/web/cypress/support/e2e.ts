import "./commands";

// React reports hydration differences and aborted requests as uncaught errors; they are not what a spec is about.
Cypress.on("uncaught:exception", (err) => !/hydrat|Minified React error #4(18|23|25)|AbortError|NEXT_REDIRECT/i.test(err.message));
