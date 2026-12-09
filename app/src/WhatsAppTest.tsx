import { BrandIcon } from "./BrandIcons";
import { useState, type FormEvent } from "react";
import { Check, LoaderCircle, Send } from "lucide-react";
import styles from "./WhatsAppTest.module.css";

// Filled with the published Floot API URL when the backend is live.
const META_TEST_API_URL = "https://tapsell-ai.floot.app/_api/meta/test";

export default function WhatsAppTestCard() {
  const [to, setTo] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState(false);
  const [sending, setSending] = useState(false);
  const configured = META_TEST_API_URL.startsWith("https://") && !META_TEST_API_URL.includes("PENDING");

  async function sendTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setResult("");
    setError(false);
    try {
      const response = await fetch(META_TEST_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Meta could not accept the test message.");
      setResult("Meta accepted the hello_world test message.");
    } catch (err) {
      setError(true);
      setResult(err instanceof Error ? err.message : "The test message could not be sent.");
    } finally {
      setSending(false);
    }
  }

  return <section className={styles.card}>
    <div className={styles.head}>
      <div className={styles.mark}><BrandIcon brand="WhatsApp" size={22}/></div>
      <div><span className={styles.eyebrow}>WHATSAPP CLOUD API</span><h3>Free test number</h3></div>
      <span className={styles.badge}>Test mode</span>
    </div>
    <p className={styles.description}>Send Meta’s approved hello_world template from the test number. Your WhatsApp recipient must first be added to the allowed test recipients in Meta for Developers.</p>
    <form onSubmit={sendTest}>
      <label htmlFor="meta-test-to">Recipient phone number</label>
      <div className={styles.row}>
        <input id="meta-test-to" type="tel" inputMode="tel" placeholder="+65 8123 4567" value={to} onChange={event => setTo(event.target.value)} required />
        <button type="submit" disabled={!configured || sending || !to.trim()}>
          {sending ? <LoaderCircle size={15} className={styles.spin}/> : <Send size={15}/>}
          {sending ? "Sending…" : "Send test"}
        </button>
      </div>
    </form>
    {!configured && <div className={styles.setup}>Backend publishing is pending. The Meta token will remain server-side.</div>}
    {result && <div className={error ? styles.error : styles.success}>{!error && <Check size={15}/>}<span>{result}</span></div>}
    <small className={styles.note}>Testing sends one real WhatsApp message to the number you enter. No customer messages are read or sent from this test.</small>
  </section>;
}
