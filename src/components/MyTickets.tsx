import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Ticket,
  QrCode,
  MapPin,
  Calendar,
  Clock,
  DoorOpen,
  Star,
  Check,
  X,
} from "lucide-react";
import type { EventType } from "./AttendeeEventHub";

interface MyTicketsProps {
  onBack: () => void;
  onEventSelect: (event: EventType) => void;
}

interface StoredTicket {
  id: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  quantity: number;
  totalPaid: number;
  purchaseDate: string;
  entryGate: string;
  qrCode: string;
  status: "active" | "used" | "expired";
}

export function MyTickets({ onBack, onEventSelect }: MyTicketsProps) {
  const [tickets, setTickets] = useState<StoredTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<StoredTicket | null>(
    null
  );
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [safetyRating, setSafetyRating] = useState(0);
  const [crowdComfort, setCrowdComfort] = useState(0);
  const [cleanliness, setCleanliness] = useState(0);
  const [reviewText, setReviewText] = useState("");

  // Mock user stats
  const userStats = {
    totalEvents: 24,
    upcomingEvents: 3,
    totalSpent: 12450,
    favoriteCategory: "Music",
    memberSince: "Jan 2024",
    reviewsWritten: 18,
    averageRating: 4.6,
  };

  useEffect(() => {
    const storedTickets = JSON.parse(
      localStorage.getItem("eventTickets") || "[]"
    );

    // If no stored tickets, add some mock data for demonstration
    if (storedTickets.length === 0) {
      const mockTickets: StoredTicket[] = [
        {
          id: "ticket-1",
          eventId: "evt-1",
          eventName: "Live Music Concert",
          eventDate: "Today",
          eventTime: "6:00 PM",
          venue: "Central Arena",
          quantity: 2,
          totalPaid: 998,
          purchaseDate: "Dec 9, 2025",
          entryGate: "Gate B",
          qrCode: "LMC-2025-AB123",
          status: "active",
        },
        {
          id: "ticket-2",
          eventId: "evt-2",
          eventName: "Tech Innovation Summit",
          eventDate: "Tomorrow",
          eventTime: "9:00 AM",
          venue: "Convention Center",
          quantity: 1,
          totalPaid: 0,
          purchaseDate: "Dec 8, 2025",
          entryGate: "Gate A",
          qrCode: "TIS-2025-CD456",
          status: "active",
        },
        {
          id: "ticket-3",
          eventId: "evt-past",
          eventName: "Jazz Night Live",
          eventDate: "Dec 5, 2025",
          eventTime: "8:00 PM",
          venue: "Blue Note Club",
          quantity: 2,
          totalPaid: 1200,
          purchaseDate: "Nov 28, 2025",
          entryGate: "Main Entrance",
          qrCode: "JNL-2025-EF789",
          status: "used",
        },
      ];
      setTickets(mockTickets);
    } else {
      setTickets(storedTickets);
    }
  }, []);

  const handleSubmitReview = () => {
    // Store review in localStorage
    const reviews = JSON.parse(localStorage.getItem("eventReviews") || "[]");
    reviews.push({
      id: `review-${Date.now()}`,
      eventId: selectedTicket?.eventId,
      userName: "You",
      rating,
      comment: reviewText,
      safetyRating,
      crowdComfort,
      cleanliness,
      date: new Date().toLocaleDateString(),
    });
    localStorage.setItem("eventReviews", JSON.stringify(reviews));

    setShowReviewModal(false);
    setSelectedTicket(null);
    setRating(0);
    setSafetyRating(0);
    setCrowdComfort(0);
    setCleanliness(0);
    setReviewText("");
  };

  const StarRating = ({
    value,
    onChange,
    label,
  }: {
    value: number;
    onChange: (val: number) => void;
    label: string;
  }) => (
    <div className="mb-4">
      <label className="block text-slate-700 mb-2">{label}</label>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="transition-transform hover:scale-110"
          >
            <Star
              className={`w-8 h-8 ${
                star <= value
                  ? "text-yellow-500 fill-yellow-500"
                  : "text-slate-300"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-blue-50/20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-slate-100 rounded-lg transition-all"
            >
              <ArrowLeft className="w-6 h-6 text-slate-700" />
            </button>
            <div className="flex-1">
              <h1 className="text-slate-900 flex items-center gap-2">
                <Ticket className="w-6 h-6 text-purple-600" />
                My Tickets
              </h1>
              <p className="text-slate-600 text-sm">
                Your registered events and tickets
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* User Stats Dashboard */}
        <div className="mb-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-lg">
          <div className="mb-6">
            <h2 className="text-2xl mb-2">Your Event Journey</h2>
            <p className="text-purple-100">
              Member since {userStats.memberSince}
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <p className="text-purple-100 text-sm mb-1">Total Events</p>
              <p className="text-3xl">{userStats.totalEvents}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <p className="text-purple-100 text-sm mb-1">Upcoming</p>
              <p className="text-3xl">{userStats.upcomingEvents}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <p className="text-purple-100 text-sm mb-1">Total Spent</p>
              <p className="text-3xl">
                ₹{userStats.totalSpent.toLocaleString()}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <p className="text-purple-100 text-sm mb-1">Avg Rating</p>
              <div className="flex items-center gap-2">
                <p className="text-3xl">{userStats.averageRating}</p>
                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
              </div>
            </div>
          </div>
        </div>

        {tickets.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 p-16 text-center">
            <Ticket className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-slate-900 text-2xl mb-2">No tickets yet</h3>
            <p className="text-slate-600 mb-6">
              Browse events and register to see your tickets here
            </p>
            <button
              onClick={onBack}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all"
            >
              Browse Events
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 overflow-hidden hover:shadow-xl transition-all"
              >
                <div className="p-8">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex-1">
                      <h3 className="text-slate-900 text-2xl mb-2">
                        {ticket.eventName}
                      </h3>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-slate-600">
                          <MapPin className="w-4 h-4" />
                          <span>{ticket.venue}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600">
                          <Calendar className="w-4 h-4" />
                          <span>{ticket.eventDate}</span>
                          <Clock className="w-4 h-4 ml-2" />
                          <span>{ticket.eventTime}</span>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`px-4 py-2 rounded-xl text-sm ${
                        ticket.status === "active"
                          ? "bg-green-100 text-green-700 border-2 border-green-300"
                          : ticket.status === "used"
                          ? "bg-blue-100 text-blue-700 border-2 border-blue-300"
                          : "bg-slate-100 text-slate-700 border-2 border-slate-300"
                      }`}
                    >
                      {ticket.status === "active"
                        ? "✓ Active"
                        : ticket.status === "used"
                        ? "Used"
                        : "Expired"}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* QR Code */}
                    <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-6 border-2 border-purple-200">
                      <div className="bg-white rounded-lg p-4 mb-4">
                        <div className="w-full aspect-square bg-gradient-to-br from-slate-900 to-purple-900 rounded-lg flex items-center justify-center">
                          <QrCode className="w-24 h-24 text-white" />
                        </div>
                      </div>
                      <p className="text-center text-slate-600 text-sm mb-1">
                        Ticket Code
                      </p>
                      <p className="text-center text-slate-900 font-mono text-sm">
                        {ticket.qrCode}
                      </p>
                    </div>

                    {/* Ticket Details */}
                    <div className="space-y-4">
                      <div className="bg-slate-50 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <DoorOpen className="w-5 h-5 text-purple-600" />
                          <span className="text-slate-600 text-sm">
                            Entry Gate
                          </span>
                        </div>
                        <p className="text-slate-900 text-xl">
                          {ticket.entryGate}
                        </p>
                      </div>

                      <div className="bg-slate-50 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Ticket className="w-5 h-5 text-purple-600" />
                          <span className="text-slate-600 text-sm">
                            Quantity
                          </span>
                        </div>
                        <p className="text-slate-900 text-xl">
                          {ticket.quantity}{" "}
                          {ticket.quantity === 1 ? "Ticket" : "Tickets"}
                        </p>
                      </div>

                      {ticket.totalPaid > 0 && (
                        <div className="bg-slate-50 rounded-xl p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Check className="w-5 h-5 text-green-600" />
                            <span className="text-slate-600 text-sm">
                              Amount Paid
                            </span>
                          </div>
                          <p className="text-slate-900 text-xl">
                            ₹{ticket.totalPaid}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-6 pt-6 border-t border-slate-200 flex gap-3">
                    <button
                      onClick={() => {
                        setSelectedTicket(ticket);
                        setShowReviewModal(true);
                      }}
                      className="flex-1 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2"
                    >
                      <Star className="w-5 h-5" />
                      Write Review
                    </button>
                    <button className="px-6 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all">
                      Share
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Review Modal */}
      {showReviewModal && selectedTicket && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in slide-in-from-bottom duration-300">
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white rounded-t-3xl">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-2xl">How was your experience?</h3>
                <button
                  onClick={() => {
                    setShowReviewModal(false);
                    setSelectedTicket(null);
                  }}
                  className="p-2 hover:bg-white/20 rounded-lg transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <p className="text-purple-100">{selectedTicket.eventName}</p>
            </div>

            <div className="p-8">
              <StarRating
                value={rating}
                onChange={setRating}
                label="Overall Rating"
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-slate-700 text-sm mb-2">
                    Safety
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setSafetyRating(star)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= safetyRating
                              ? "text-green-500 fill-green-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 text-sm mb-2">
                    Crowd Comfort
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setCrowdComfort(star)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= crowdComfort
                              ? "text-blue-500 fill-blue-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 text-sm mb-2">
                    Cleanliness
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setCleanliness(star)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= cleanliness
                              ? "text-purple-500 fill-purple-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-slate-700 mb-2">
                  Share your feedback
                </label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value.slice(0, 500))}
                  placeholder="Tell us about your experience at this event..."
                  rows={4}
                  maxLength={500}
                  className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-none"
                />
                <p className="text-slate-500 text-sm mt-1">
                  {reviewText.length}/500 characters
                </p>
              </div>

              <button
                onClick={handleSubmitReview}
                disabled={rating === 0}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-lg hover:shadow-xl hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
