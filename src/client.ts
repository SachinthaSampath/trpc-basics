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