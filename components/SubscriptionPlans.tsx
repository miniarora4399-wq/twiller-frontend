"use client";

import React from "react";
import {useState} from "react";
import axiosInstance from "@/lib/axiosInstance";
import VerifyEmailNotice from "./VerifyEmailNotice";
import PaymentTimingDialog from "./PaymentTimingDialog";
import { Feather, Layers, Gem, Crown } from "lucide-react";
import styles from "./SubscriptionPlans.module.css";

declare global {
    interface Window {
       Razorpay : new (options: any) =>{
        open: () => void;
        close?: () => void;
       };
    }
}

const plans = [
   {name:"Free", price:0, limit: "1 tweet"},
   {name:"Bronze", price:100, limit: "3 tweets"},
   {name:"Silver", price:300, limit: "5 tweets"},
   {name:"Gold", price:1000, limit: "Unlimited tweets"},
];
const planIcons = { Free: Feather, Bronze: Layers, Silver: Gem, Gold: Crown };
function isPaymentWindowOpen() {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23",
  }).format(new Date());
  return hour === "10";
}
export default function SubscriptionPlans(){
    const [loading, setloading] = useState(false);
    const [message, setmessage] = useState("");
    const [timingDialogOpen, setTimingDialogOpen] = useState(false);

    const subscribe = async (plan:string) =>
    {
        if(plan === "Free"){
            setmessage("Free Plan is available by default.");
            return;
        }

        setmessage("");
        if (!isPaymentWindowOpen()) {
            setTimingDialogOpen(true);
            return;
        }

        setloading(true);

        try{
            // Check time and create Razorpay order on backend
            console.log("Selected plan:", plan);
            const orderRes = await axiosInstance.post(
                "/subscription/create-order",
                {plan}
            );
            
            const {orderId,amount,currency,keyId,cutoff,serverNow} = orderRes.data;
            const deadline = Date.now() + Math.max(0, cutoff - serverNow);

            // Load Razorpay checkout script
            if(!window.Razorpay){
                await new Promise<void>((resolve,rejects) => {
                    const script = document.createElement("script");
                    script.src = "https://checkout.razorpay.com/v1/checkout.js";
                    script.onload = () => resolve();
                    script.onerror = () =>
                        rejects(new Error("Unable to load Razorpay."));
                        document.body.appendChild(script);
                });
            }

                 if (Date.now() >= deadline) {
                    setmessage("Payment window has closed.");
                    setTimingDialogOpen(true);
                    setloading(false);
                    return;
                 }
                 let cutoffTimer: ReturnType<typeof setTimeout>;
                 const checkout = new window.Razorpay({
                     key : keyId,
                amount,
                currency,
                name : "Twiller",
                description : `${plan} Subscription`,
                order_id: orderId,

                handler: async (response: {
                    razorpay_order_id : string;
                    razorpay_payment_id : string;
                    razorpay_signature : string;

                }) =>
                    {
                        clearTimeout(cutoffTimer);
                        try{
                            const verifyRes = await axiosInstance.post(
                                "/subscription/verify-payment",
                                response
                            );
                            setmessage(verifyRes.data.message);
                        } catch(error:any){
                            setmessage(error.response?.data?.message || "payment verification failed");
                        } finally {
                            setloading(false);
                        }
                    },
               modal: {
                  ondismiss: () => { clearTimeout(cutoffTimer); setloading(false); },
               },
             });
             cutoffTimer = setTimeout(() => {
                checkout.close?.();
                setmessage("Payment window has closed.");
                setloading(false);
             }, Math.max(0, deadline - Date.now()));
             checkout.open();
        } catch(error:any){
            console.log(
              "Subscription error:", error.response?.data || error.message);
        
            setmessage(error.response?.data?.message || error.message || "Unable to start subscription");
            if (error.response?.status === 400 && /10 AM to 11 AM IST/.test(error.response?.data?.message || "")) {
                setTimingDialogOpen(true);
            }
            setloading(false);
        }
    };

return (
    <div className={styles.plans}>
      <PaymentTimingDialog open={timingDialogOpen} onClose={() => setTimingDialogOpen(false)} />
      <div className={styles.full}><VerifyEmailNotice /></div>
      {plans.map((plan) => {
        const Icon = planIcons[plan.name as keyof typeof planIcons];
        return (
        <div
          key={plan.name}
          className={styles.card}
          data-plan={plan.name}
        >
          <div className={styles.iconStage} aria-hidden="true">
            <div className={styles.planIcon}><Icon size={27} strokeWidth={1.7} /></div>
          </div>
          <h2 className={styles.planTitle}>
            {plan.name} Plan
          </h2>

          <p className={styles.price}>
            ₹{plan.price}
            <span> / month</span>
          </p>

          <p className={styles.limit}>
            Tweet limit: {plan.limit}
          </p>

          <button
            type="button"
            disabled={loading}
            onClick={() => subscribe(plan.name)}
            className={styles.choose}
          >
            {loading
              ? "Processing..."
              : plan.name === "Free"
                ? "Current Free Plan"
                : `Choose ${plan.name}`}
          </button>
        </div>
      );})}

      {message && (
        <p className={styles.full} role="status">
          {message}
        </p>
      )}
    </div>
  );
}
