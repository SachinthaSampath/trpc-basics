# tRPC

**tRPC (TypeScript Remote Procedure Call)** is a library that allows you to build fully typesafe APIs without schemas or code generation

It creates a "magical" link where your backend types are automatically inferred by your frontend. If you change a property name on your server, your client code immediately breaks (turns red) in your IDE, preventing runtime errors.

### The Core Concept

In a standard REST API, the frontend doesn't know what the backend returns unless you manually write TypeScript interfaces for both sides.

**With tRPC:**

1. You define a **Router** on the backend (your API endpoints).
2. You export the **Type** of that router.
3. The frontend imports that **Type** (not the actual code) and uses it to strictly type the network requests.

### The Basic Setup

To understand the mechanics, let's look at a minimal example (ignoring specific framework adapters like Next.js for a moment).

### 1. The Backend (`server.ts`)

You initialize tRPC, define a router, and create "procedures" (which are essentially your API endpoints).

```bash
import { initTRPC } from "@trpc/server";
import { createHTTPServer } from "@trpc/server/adapters/standalone";
// used for validation
import { z } from "zod";

// Initialize tRPC
const t = initTRPC.create();

// Create a router
export const appRouter = t.router({
  // Define a "procedure" named 'getUser'
  getUser: t.procedure
    // .input validates the data coming from the client
    .input(z.object({ id: z.string() }))
    // .query is for fetching data (like GET)
    .query((opts) => {
      const { input } = opts;
      // Simulate DB call
      return { id: input.id, name: "John Doe", role: "admin", email: "john.doe@example.com" };
    }),

  // Define a "mutation"
  createUser: t.procedure.input(z.object({ name: z.string(), email: z.string(), role: z.string() })).mutation((opts) => {
    return { success: true, message: "User created successfully" };
  }),
});

export type AppRouter = typeof appRouter;

// Start the HTTP server
const server = createHTTPServer({
  router: appRouter,
});

server.listen(3000);
console.log("🚀 Server listening on http://localhost:3000");

```

### 2. The Frontend (`client.ts`)

On the client, you create a proxy. Notice we import `AppRouter` (the type), but we **do not** import the actual server code.

```bash
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";

// Import the TYPE only. This disappears at runtime/compilation.
import type { AppRouter } from "./server";

// 1. Create the client using the generic type <AppRouter>
const client = createTRPCProxyClient<AppRouter>({
  links: [httpBatchLink({ url: "http://localhost:3000" })],
});

async function main() {
  const user = await client.getUser.query({ id: "1" });
  console.log(user);

  const newUser = await client.createUser.mutate({ name: "John Doe", email: "john.doe@example.com", role: "admin" });
  console.log(newUser);
}

main();
```

### How It Works Under the Hood

While it looks like you are calling backend functions directly on the frontend, tRPC is actually communicating over standard HTTP.

1. **The Proxy:** When you run `client.getUser.query(...)`, the tRPC client turns that into an HTTP request.
2. **The Transport:** It sends a request to `http://localhost:3000/trpc/getUser?input={"id":"123"}`.
3. **The Server:** The backend receives the request, uses `zod` to validate that `id` is a string, runs the function, and returns JSON.
4. **The Magic:** Because you shared the `AppRouter` type, TypeScript forces the frontend code to match the backend requirements _before_ you even run the app.

| **Term**      | **Definition**                                           | **REST Equivalent**                  |
| ------------- | -------------------------------------------------------- | ------------------------------------ |
| **Router**    | A collection of procedures.                              | A Controller or list of Routes       |
| **Procedure** | A single API endpoint.                                   | A specific Route (e.g., `/api/user`) |
| **Query**     | Used for fetching data.                                  | `GET` request                        |
| **Mutation**  | Used for creating/updating data.                         | `POST`, `PUT`, `DELETE` request      |
| **Input**     | The arguments the procedure accepts.                     | Request Body or Query Params         |
| **Context**   | Data shared between all procedures (e.g., User session). | Middleware / `req.user`              |
