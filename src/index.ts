import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { logger } from "hono/logger";
import nodemailer from "nodemailer";
import { batchSchema, sendSchema } from "./schemas/email";

if (!process.env.API_TOKEN) throw new Error("API_TOKEN env var is required");

const app = new Hono();
const withAuth = bearerAuth({ token: process.env.API_TOKEN });

app.use("*", logger());

app.get("/health", (c) => {
  return c.text("OK");
});

app.post("/send", withAuth, zValidator("json", sendSchema), async (c) => {
  const body = c.req.valid("json");

  const transporter = nodemailer.createTransport({
    host: body.host,
    port: body.port,
    auth: {
      user: body.user,
      pass: body.pass,
    },
  });

  try {
    await transporter.verify();
  } catch (error) {
    console.log("error :", error);
    return c.json(
      { success: false, error: "Failed to connect to SMTP server" },
      400,
    );
  }

  try {
    const mail = await transporter.sendMail({
      from: body.from || body.user,
      to: body.to,
      subject: body.subject,
      text: body.text,
      html: body.html,
    });

    console.log("Message sent: %s", mail.messageId);
    return c.json({ success: true, messageId: mail.messageId });
  } catch (error) {
    console.log("error :", error);
    return c.json({ success: false, error: "Failed to send email" }, 400);
  }
});

app.post("/batch", withAuth, zValidator("json", batchSchema), async (c) => {
  const body = c.req.valid("json");

  const transporter = nodemailer.createTransport({
    host: body.host,
    port: body.port,
    auth: {
      user: body.user,
      pass: body.pass,
    },
  });

  try {
    await transporter.verify();
  } catch (error) {
    console.log("error :", error);
    return c.json(
      { success: false, error: "Failed to connect to SMTP server" },
      400,
    );
  }

  const results: { to: string; success: boolean; messageId?: string }[] = [];

  for (const recipient of body.recipients) {
    try {
      const mail = await transporter.sendMail({
        from: body.from || body.user,
        to: recipient,
        subject: body.subject,
        text: body.text,
        html: body.html,
      });
      console.log("Message sent to %s: %s", recipient, mail.messageId);
      results.push({ to: recipient, success: true, messageId: mail.messageId });
    } catch (error) {
      console.log("error sending to %s:", recipient, error);
      results.push({ to: recipient, success: false });
    }
  }

  const sent = results.filter((r) => r.success).length;
  const failed = results.length - sent;

  return c.json({
    success: sent > 0,
    results,
    summary: { total: results.length, sent, failed },
  });
});

export default {
  port: process.env.PORT || 3000,
  fetch: app.fetch,
};
