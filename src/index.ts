import { Hono } from "hono";
import nodemailer from "nodemailer";

const app = new Hono();

app.get("/health", (c) => {
  return c.text("OK");
});

app.post("/send", async (c) => {
  const body = await c.req.json<{
    host: string;
    port: number;
    user: string;
    pass: string;
    from?: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
  }>();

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

export default {
  port: process.env.PORT || 3000,
  fetch: app.fetch,
};
