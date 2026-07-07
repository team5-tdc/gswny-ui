import { useEffect, useMemo, useState } from "react";
import { collection, orderBy, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { subscribeCollection } from "./subscribe";
import type { Notification, NotificationDoc, Role } from "./types";

const notificationsCol = collection(db, "notifications");

export function useNotifications(audience: Role) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useMemo(
    () => query(notificationsCol, where("audience", "==", audience), orderBy("createdAt", "desc")),
    [audience]
  );

  useEffect(() => {
    setLoading(true);
    return subscribeCollection<NotificationDoc>(
      q,
      items => { setNotifications(items); setLoading(false); },
      err => { setError(err.message); setLoading(false); }
    );
  }, [q]);

  return { notifications, loading, error };
}
