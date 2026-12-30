import SubscriptionPlans from "@/components/SubscriptionPlans";
import styles from "@/components/SubscriptionPlans.module.css";

export default function SubscriptionPage(){
    return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>TWILLER MEMBERSHIP</p>
        <h1>Choose Your Subscription</h1>
        <p>Compare plans and choose the posting limit that fits you.</p>
      </header>
      <SubscriptionPlans />
    </main>
  );
}
