"use client";

import { useEffect, useState } from "react";
import { removePushSubscriptionAction, savePushSubscriptionAction } from "@/features/notifications/actions";

type PushStatus = "checking" | "unsupported" | "unconfigured" | "available" | "denied" | "subscribed" | "working" | "error";
type PushPayload = { endpoint: string; keys: { p256dh: string; auth: string } };

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function getSubscriptionPayload(subscription: PushSubscription): PushPayload {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
    throw new Error("The browser returned an incomplete push subscription.");
  }
  return {
    endpoint: json.endpoint,
    keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
  };
}

function decodeApplicationServerKey(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const decoded = window.atob(padded);
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
}

function subscriptionErrorMessage(code: string) {
  switch (code) {
    case "configuration":
      return "La clé serveur Supabase manque dans Vercel : ajoutez SUPABASE_SECRET_KEY ou SUPABASE_SERVICE_ROLE_KEY pour Production.";
    case "save-failed":
      return "Supabase n’a pas enregistré l’abonnement. Vérifiez la migration notifications_and_push et les journaux Vercel.";
    case "invalid-subscription":
      return "Le navigateur a fourni un abonnement push invalide.";
    case "unauthorized":
      return "Votre session a expiré. Reconnectez-vous puis réessayez.";
    default:
      return "Impossible d’enregistrer l’abonnement push. Vérifiez les journaux Vercel.";
  }
}

function pushErrorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "InvalidAccessError") {
    return "La clé publique VAPID de Production est invalide. Vérifiez qu’elle correspond à la clé privée configurée sur le serveur.";
  }
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "L’autorisation de notification a été refusée dans le navigateur.";
  }
  return "L’activation a échoué. Vérifiez la connexion puis réessayez.";
}

export function PushNotificationSettings() {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!publicKey) {
          if (active) setStatus("unconfigured");
          return;
        }
        if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
          if (active) setStatus("unsupported");
          return;
        }

        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
        const currentSubscription = await registration.pushManager.getSubscription();
        if (currentSubscription) {
          const result = await savePushSubscriptionAction(getSubscriptionPayload(currentSubscription));
          if (result.error) {
            if (active) {
              setFeedback(subscriptionErrorMessage(result.error));
              setStatus("error");
            }
            return;
          }
        }
        if (!active) return;
        setSubscription(currentSubscription);
        setStatus(currentSubscription ? "subscribed" : Notification.permission === "denied" ? "denied" : "available");
      })
      .catch((error: unknown) => {
        console.error("Could not initialize push notifications.", error);
        if (active) {
          setFeedback("Impossible de préparer les notifications sur cet appareil.");
          setStatus("error");
        }
      });

    return () => { active = false; };
  }, []);

  async function enablePush() {
    if (!publicKey) return;
    setStatus("working");
    setFeedback("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "available");
        setFeedback(permission === "denied"
          ? "L’autorisation a été refusée. Vous pouvez la modifier dans les réglages du navigateur."
          : "Autorisez les notifications pour les activer.");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const nextSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeApplicationServerKey(publicKey),
      });
      const result = await savePushSubscriptionAction(getSubscriptionPayload(nextSubscription));
      if (result.error) {
        await nextSubscription.unsubscribe();
        setStatus("error");
        setFeedback(subscriptionErrorMessage(result.error));
        return;
      }
      setSubscription(nextSubscription);
      setStatus("subscribed");
      setFeedback("Les notifications push sont activées sur cet appareil.");
    } catch (error) {
      console.error("Could not enable push notifications.", error);
      setStatus("error");
      setFeedback(pushErrorMessage(error));
    }
  }

  async function disablePush() {
    if (!subscription) return;
    setStatus("working");
    setFeedback("");
    try {
      const result = await removePushSubscriptionAction(subscription.endpoint);
      if (result.error) throw new Error(result.error);
      const unsubscribed = await subscription.unsubscribe();
      if (!unsubscribed) throw new Error("The browser refused to unsubscribe.");
      setSubscription(null);
      setStatus("available");
      setFeedback("Les notifications push sont désactivées sur cet appareil.");
    } catch (error) {
      console.error("Could not disable push notifications.", error);
      setStatus("error");
      setFeedback("La désactivation a échoué. Réessayez ou retirez l’autorisation dans les réglages du navigateur.");
    }
  }

  return (
    <section className="rounded-2xl border border-[#e4e8ed] bg-white p-5 shadow-sm" aria-labelledby="push-settings-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="push-settings-title" className="font-bold text-[#102844]">Notifications sur cet appareil</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#536175]">
            Recevez une alerte même lorsque ClassHub n’est pas ouvert. Vous pouvez retirer cette autorisation à tout moment.
          </p>
        </div>
        {status === "subscribed" ? (
          <button type="button" onClick={disablePush} className="rounded-xl border border-[#d7e1ed] px-4 py-2.5 text-sm font-semibold text-[#314967]">
            Désactiver
          </button>
        ) : status === "available" ? (
          <button type="button" onClick={enablePush} className="rounded-xl bg-[#18385a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#102844]">
            Activer les notifications
          </button>
        ) : status === "working" || status === "checking" ? (
          <span className="text-sm text-[#536175]" role="status">Préparation…</span>
        ) : null}
      </div>
      {status === "unconfigured" && (
        <p className="mt-3 text-sm text-amber-800">
          La clé publique <code>NEXT_PUBLIC_VAPID_PUBLIC_KEY</code> manque dans le build de production. L’administrateur doit l’ajouter aux variables Vercel de Production puis redéployer.
        </p>
      )}
      {status === "unsupported" && (
        <p className="mt-3 text-sm text-[#536175]">Ce navigateur ne prend pas en charge les notifications push.</p>
      )}
      {status === "denied" && (
        <p className="mt-3 text-sm text-amber-800">L’autorisation est bloquée dans les réglages du navigateur. Les notifications internes restent disponibles.</p>
      )}
      {feedback && <p className="mt-3 text-sm text-[#536175]" role="status">{feedback}</p>}
      <p className="mt-3 text-xs leading-5 text-[#536175]">
        Sur iPhone/iPad, ajoutez d’abord ClassHub à l’écran d’accueil et utilisez iOS 16.4 ou une version ultérieure.
      </p>
    </section>
  );
}
