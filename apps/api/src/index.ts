import Fastify from "fastify";
import { Protected } from "./routes/protected/index.ts";
import { Public } from "./routes/public/index.ts";

const app = Fastify({
  logger: true,
});

app.register(Protected);
app.register(Public);

try {
  await app.listen({ port: 3012 });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
