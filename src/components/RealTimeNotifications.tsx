import { useState, useEffect } from "react";
import {
  X,
  AlertTriangle,
  Info,
  CheckCircle,
  Navigation,
  Users,
  Activity,
} from "lucide-react";

interface Notification {
  id: string;
  type: "warning" | "info" | "success" | "alert";
  title: string;
  message: string;
  timestamp: Date;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function RealTimeNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  // Mock real-time data generator
  useEffect(() => {
    const mockNotifications: Omit<Notification, "id" | "timestamp">[] = [
      {
        type: "warning",
        title: "Zone C Ahead Congested",
        message:
          "High crowd density detected. Redirecting you to safer path via Zone B.",
      },
      {
        type: "info",
        title: "Gate A Now Open",
        message: "Estimated wait time: 3 minutes. Crowd level: Medium",
      },
      {
        type: "success",
        title: "Medical Station Available",
        message: "First Aid Station 200m ahead on your route. No wait time.",
      },
      {
        type: "alert",
        title: "Weather Update",
        message:
          "Light rain expected in 30 minutes. Covered areas available at Zone D.",
      },
      {
        type: "info",
        title: "Restroom Queue Update",
        message:
          "Restroom Zone B has shorter queue (2 min wait) vs Zone A (8 min wait)",
      },
      {
        type: "warning",
        title: "Performance Starting Soon",
        message:
          "Main Stage performance begins in 15 minutes. Expect increased crowd movement.",
      },
    ];

    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex < mockNotifications.length) {
        const newNotification: Notification = {
          ...mockNotifications[currentIndex],
          id: `notif-${Date.now()}-${currentIndex}`,
          timestamp: new Date(),
        };

        setNotifications((prev) => [newNotification, ...prev].slice(0, 5));
        currentIndex++;
      } else {
        currentIndex = 0; // Restart cycle
      }
    }, 8000); // New notification every 8 seconds

    return () => clearInterval(interval);
  }, []);

  const handleDismiss = (id: string) => {
    setDismissed((prev) => new Set([...prev, id]));
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 300);
  };

  const visibleNotifications = notifications.filter(
    (n) => !dismissed.has(n.id)
  );

  if (visibleNotifications.length === 0) return null;

  return (
    <div className="fixed top-20 right-6 z-50 space-y-3 max-w-md">
      {visibleNotifications.map((notification) => {
        const Icon =
          notification.type === "warning"
            ? AlertTriangle
            : notification.type === "success"
            ? CheckCircle
            : notification.type === "alert"
            ? Activity
            : Info;

        const colors =
          notification.type === "warning"
            ? "from-amber-500 to-orange-500 border-amber-300"
            : notification.type === "success"
            ? "from-emerald-500 to-green-500 border-emerald-300"
            : notification.type === "alert"
            ? "from-red-500 to-rose-500 border-red-300"
            : "from-blue-500 to-indigo-500 border-blue-300";

        return (
          <div
            key={notification.id}
            className={`animate-in slide-in-from-right duration-500 ${
              dismissed.has(notification.id)
                ? "animate-out slide-out-to-right"
                : ""
            }`}
          >
            <div
              className={`bg-gradient-to-r ${colors} rounded-2xl shadow-2xl p-5 border-2 text-white relative overflow-hidden`}
            >
              {/* Animated background pattern */}
              <div className="absolute inset-0 opacity-10">
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
                    backgroundSize: "20px 20px",
                  }}
                />
              </div>

              <div className="relative">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h4 className="font-semibold text-lg">
                        {notification.title}
                      </h4>
                      <button
                        onClick={() => handleDismiss(notification.id)}
                        className="p-1 hover:bg-white/20 rounded-lg transition-all flex-shrink-0 ml-2"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-white/90 text-sm leading-relaxed mb-3">
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/70">
                        {new Date().toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {notification.action && (
                        <button
                          onClick={notification.action.onClick}
                          className="px-3 py-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-sm font-medium transition-all flex items-center gap-1"
                        >
                          <Navigation className="w-3 h-3" />
                          {notification.action.label}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live indicator */}
                <div className="absolute -top-1 -right-1 flex items-center gap-1 px-2 py-0.5 bg-white/20 backdrop-blur-sm rounded-full">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                  <span className="text-[10px] font-medium">LIVE</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
