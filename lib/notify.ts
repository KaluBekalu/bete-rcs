import 'server-only';
import { env } from '@/lib/env';

export interface Notifier {
  // Sends a plain-text message to a user identified by Telegram ID.
  send(telegramId: string, text: string): Promise<void>;
}

class ConsoleNotifier implements Notifier {
  async send(telegramId: string, text: string) {
    console.log(`[notify → tg:${telegramId}] ${text}`);
  }
}

// Production notifier: plain Bot API, no SDK needed.
class TelegramNotifier implements Notifier {
  constructor(private botToken: string) {}
  async send(telegramId: string, text: string) {
    await fetch(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: telegramId, text }),
    }).catch(() => {});
  }
}

export const notifier: Notifier =
  env.NOTIFIER === 'telegram' && env.TELEGRAM_BOT_TOKEN
    ? new TelegramNotifier(env.TELEGRAM_BOT_TOKEN)
    : new ConsoleNotifier();
