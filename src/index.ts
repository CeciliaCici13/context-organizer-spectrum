import { Spectrum } from "spectrum-ts";
import { imessage } from "spectrum-ts/providers/imessage";
import { handle } from "./handler";

const app = await Spectrum({
  projectId: process.env.PROJECT_ID!,
  projectSecret: process.env.PROJECT_SECRET!,
  providers: [imessage.config()],
});

for await (const [, message] of app.messages) {
  if (message.direction !== "inbound") continue;
  if (message.content.type !== "text") continue;

  await message.space.responding(async () => {
    const reply = await handle(message.content.type === "text" ? message.content.text : "");
    await message.reply(reply);
  });
}
