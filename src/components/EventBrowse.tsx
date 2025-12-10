import { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Shield,
  Ticket,
  Star,
  Search,
  Filter,
  Clock,
  TrendingUp,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import type { EventType } from "./AttendeeEventHub";

interface EventBrowseProps {
  onBack: () => void;
  onEventSelect: (event: EventType) => void;
  onViewTickets: () => void;
}

export function EventBrowse({
  onBack,
  onEventSelect,
  onViewTickets,
}: EventBrowseProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<string[]>(["nearby"]);

  const filters = [
    { id: "nearby", label: "Nearby", icon: MapPin },
    { id: "today", label: "Today", icon: Calendar },
    { id: "free", label: "Free", icon: Ticket },
    { id: "paid", label: "Paid", icon: TrendingUp },
    { id: "calm", label: "Low Crowd", icon: Users },
  ];

  const events: EventType[] = [
    {
      id: "evt-1",
      name: "Live Music Concert",
      image:
        "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800",
      location: "2.3 km away",
      venue: "Central Arena",
      date: "Today",
      time: "6:00 PM",
      crowdStatus: "busy",
      safetyScore: 84,
      price: 499,
      isFree: false,
      category: "Music",
      description:
        "Experience an unforgettable evening with top artists performing live. State-of-the-art sound system and premium seating arrangements.",
      expectedAttendance: 5000,
      hostName: "EventPro Entertainment",
      bestGate: "Gate B",
      queueTime: 15,
      reviews: [
        {
          id: "rev-1",
          userName: "Priya Sharma",
          rating: 5,
          comment:
            "Amazing concert! The sound quality was exceptional and the venue was well-organized. Security was tight and I felt very safe throughout.",
          safetyRating: 5,
          crowdComfort: 4,
          cleanliness: 5,
          date: "Dec 8, 2025",
        },
        {
          id: "rev-2",
          userName: "Rahul Verma",
          rating: 4,
          comment:
            "Great experience overall. The entry process was smooth but it got a bit crowded near the stage. Would definitely recommend!",
          safetyRating: 4,
          crowdComfort: 3,
          cleanliness: 4,
          date: "Dec 7, 2025",
        },
        {
          id: "rev-3",
          userName: "Ananya Reddy",
          rating: 4,
          comment:
            "Loved the performances! The DrishtiX app helped me navigate to my seat easily. Food options were limited though.",
          safetyRating: 5,
          crowdComfort: 4,
          cleanliness: 4,
          date: "Dec 6, 2025",
        },
      ],
      averageRating: 4.3,
    },
    {
      id: "evt-2",
      name: "Tech Innovation Summit",
      image:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
      location: "5.1 km away",
      venue: "Convention Center",
      date: "Tomorrow",
      time: "9:00 AM",
      crowdStatus: "calm",
      safetyScore: 92,
      price: 0,
      isFree: true,
      category: "Technology",
      description:
        "Join industry leaders and innovators for a day of inspiring talks, networking, and hands-on workshops on the latest in tech.",
      expectedAttendance: 2000,
      hostName: "TechHub India",
      bestGate: "Gate A",
      queueTime: 5,
      reviews: [
        {
          id: "rev-4",
          userName: "Vikram Singh",
          rating: 5,
          comment:
            "Incredible lineup of speakers! The AI workshop was particularly insightful. Networking opportunities were excellent.",
          safetyRating: 5,
          crowdComfort: 5,
          cleanliness: 5,
          date: "Dec 5, 2025",
        },
        {
          id: "rev-5",
          userName: "Sneha Patel",
          rating: 5,
          comment:
            "Best tech event I've attended this year! Free entry with top-quality content. The venue was spacious and well-organized.",
          safetyRating: 5,
          crowdComfort: 5,
          cleanliness: 5,
          date: "Dec 4, 2025",
        },
        {
          id: "rev-6",
          userName: "Aditya Gupta",
          rating: 4,
          comment:
            "Great event with valuable insights. Parking was a bit challenging but overall worth attending. Met some amazing people!",
          safetyRating: 4,
          crowdComfort: 5,
          cleanliness: 5,
          date: "Dec 3, 2025",
        },
      ],
      averageRating: 4.7,
    },
    {
      id: "evt-3",
      name: "Food & Culture Festival",
      image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800",
      location: "1.8 km away",
      venue: "Riverfront Park",
      date: "Today",
      time: "4:00 PM",
      crowdStatus: "crowded",
      safetyScore: 76,
      price: 299,
      isFree: false,
      category: "Food",
      description:
        "Explore diverse cuisines from around the world, live cooking demos, and cultural performances in a vibrant outdoor setting.",
      expectedAttendance: 8000,
      hostName: "City Cultural Trust",
      bestGate: "Gate C",
      queueTime: 25,
      reviews: [
        {
          id: "rev-7",
          userName: "Meera Krishnan",
          rating: 4,
          comment:
            "Amazing variety of food! The crowd was heavy but the DrishtiX app helped me find less crowded areas. Live music was fantastic.",
          safetyRating: 4,
          crowdComfort: 3,
          cleanliness: 4,
          date: "Dec 8, 2025",
        },
        {
          id: "rev-8",
          userName: "Arjun Mehta",
          rating: 4,
          comment:
            "Great food festival with authentic cuisines from different regions. A bit crowded but security was visible everywhere.",
          safetyRating: 4,
          crowdComfort: 3,
          cleanliness: 4,
          date: "Dec 7, 2025",
        },
        {
          id: "rev-9",
          userName: "Kavya Nair",
          rating: 4,
          comment:
            "Loved the cultural performances! Food was delicious. Queue times were long but moved steadily. Good value for money.",
          safetyRating: 3,
          crowdComfort: 3,
          cleanliness: 4,
          date: "Dec 6, 2025",
        },
      ],
      averageRating: 4.1,
    },
    {
      id: "evt-4",
      name: "Startup Networking Meetup",
      image:
        "https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=800",
      location: "3.5 km away",
      venue: "Innovation Hub",
      date: "Dec 10",
      time: "5:30 PM",
      crowdStatus: "calm",
      safetyScore: 95,
      price: 0,
      isFree: true,
      category: "Business",
      description:
        "Connect with fellow entrepreneurs, investors, and mentors. Pitch sessions, panel discussions, and networking opportunities.",
      expectedAttendance: 300,
      hostName: "Startup Community",
      bestGate: "Main Entrance",
      queueTime: 3,
      reviews: [
        {
          id: "rev-10",
          userName: "Rohan Kapoor",
          rating: 5,
          comment:
            "Perfect networking event! Met potential investors and like-minded entrepreneurs. The pitch sessions were very well organized.",
          safetyRating: 5,
          crowdComfort: 5,
          cleanliness: 5,
          date: "Dec 5, 2025",
        },
        {
          id: "rev-11",
          userName: "Ishita Desai",
          rating: 4,
          comment:
            "Good platform for startups. Made valuable connections. Coffee and snacks provided were a nice touch!",
          safetyRating: 5,
          crowdComfort: 5,
          cleanliness: 4,
          date: "Dec 4, 2025",
        },
      ],
      averageRating: 4.5,
    },
    {
      id: "evt-5",
      name: "Art & Design Exhibition",
      image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=800",
      location: "4.2 km away",
      venue: "Modern Art Gallery",
      date: "Dec 11",
      time: "11:00 AM",
      crowdStatus: "calm",
      safetyScore: 88,
      price: 150,
      isFree: false,
      category: "Art",
      description:
        "Discover contemporary art from emerging and established artists. Interactive installations and live art demonstrations.",
      expectedAttendance: 1500,
      hostName: "Gallery Collective",
      bestGate: "Gallery Entrance",
      queueTime: 8,
      reviews: [
        {
          id: "rev-12",
          userName: "Simran Bhatia",
          rating: 5,
          comment:
            "Absolutely stunning exhibition! The curation was impeccable. Loved the interactive installations. A must-visit for art lovers.",
          safetyRating: 5,
          crowdComfort: 5,
          cleanliness: 5,
          date: "Dec 7, 2025",
        },
        {
          id: "rev-13",
          userName: "Karthik Iyer",
          rating: 4,
          comment:
            "Great collection of contemporary art. The gallery space was well-lit and spacious. Artist talks were very insightful.",
          safetyRating: 4,
          crowdComfort: 5,
          cleanliness: 5,
          date: "Dec 6, 2025",
        },
      ],
      averageRating: 4.6,
    },
    {
      id: "evt-6",
      name: "Marathon Run for Charity",
      image:
        "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=800",
      location: "6.7 km away",
      venue: "City Sports Complex",
      date: "Dec 12",
      time: "6:00 AM",
      crowdStatus: "busy",
      safetyScore: 90,
      price: 500,
      isFree: false,
      category: "Sports",
      description:
        "Join thousands of runners for a 10K charity marathon. All proceeds go to local education initiatives. Includes medals and refreshments.",
      expectedAttendance: 3000,
      hostName: "Run for Change Foundation",
      bestGate: "Registration Zone A",
      queueTime: 12,
      reviews: [
        {
          id: "rev-14",
          userName: "Deepak Rao",
          rating: 5,
          comment:
            "Excellently organized marathon! Water stations were well-placed, volunteers were supportive. The cause makes it even more special!",
          safetyRating: 5,
          crowdComfort: 4,
          cleanliness: 5,
          date: "Dec 5, 2025",
        },
        {
          id: "rev-15",
          userName: "Pooja Malhotra",
          rating: 5,
          comment:
            "Amazing experience! The route was scenic and well-marked. Medical support was readily available. Proud to support education!",
          safetyRating: 5,
          crowdComfort: 4,
          cleanliness: 5,
          date: "Dec 4, 2025",
        },
        {
          id: "rev-16",
          userName: "Nikhil Joshi",
          rating: 4,
          comment:
            "Great charity run! Smooth registration and good crowd management. The finisher medal is beautiful. Will participate again!",
          safetyRating: 4,
          crowdComfort: 4,
          cleanliness: 5,
          date: "Dec 3, 2025",
        },
      ],
      averageRating: 4.8,
    },
  ];

  const toggleFilter = (filterId: string) => {
    setSelectedFilters((prev) =>
      prev.includes(filterId)
        ? prev.filter((f) => f !== filterId)
        : [...prev, filterId]
    );
  };

  const getCrowdBadge = (status: string) => {
    switch (status) {
      case "calm":
        return {
          label: "Low Crowd",
          color: "bg-green-100 text-green-700 border-green-300",
          icon: "🟢",
        };
      case "busy":
        return {
          label: "Moderate",
          color: "bg-yellow-100 text-yellow-700 border-yellow-300",
          icon: "🟡",
        };
      case "crowded":
        return {
          label: "High Crowd",
          color: "bg-red-100 text-red-700 border-red-300",
          icon: "🔴",
        };
      default:
        return {
          label: "Unknown",
          color: "bg-gray-100 text-gray-700 border-gray-300",
          icon: "⚪",
        };
    }
  };

  const getSafetyColor = (score: number) => {
    if (score >= 85) return "text-green-600";
    if (score >= 70) return "text-yellow-600";
    return "text-red-600";
  };

  const filteredEvents = events.filter((event) => {
    if (
      searchQuery &&
      !event.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }

    if (selectedFilters.includes("today") && event.date !== "Today")
      return false;
    if (selectedFilters.includes("free") && !event.isFree) return false;
    if (selectedFilters.includes("paid") && event.isFree) return false;
    if (selectedFilters.includes("calm") && event.crowdStatus !== "calm")
      return false;

    return true;
  });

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
                <Sparkles className="w-6 h-6 text-purple-600" />
                Explore Events
              </h1>
              <p className="text-slate-600 text-sm">
                Discover, register, and attend events near you
              </p>
            </div>
            <button
              onClick={onViewTickets}
              className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200 transition-all"
            >
              <Ticket className="w-5 h-5" />
              <span>My Tickets</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events by name, location, or category..."
              className="w-full pl-12 pr-4 py-4 bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="mb-8 bg-white rounded-2xl shadow-md border-2 border-slate-200 p-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-5 h-5 text-slate-600" />
            <span className="text-slate-700 mr-2">Filters:</span>
            {filters.map((filter) => {
              const Icon = filter.icon;
              const isSelected = selectedFilters.includes(filter.id);
              return (
                <button
                  key={filter.id}
                  onClick={() => toggleFilter(filter.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                    isSelected
                      ? "bg-purple-600 text-white shadow-lg"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{filter.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Events Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => {
            const crowdBadge = getCrowdBadge(event.crowdStatus);
            return (
              <div
                key={event.id}
                className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                onClick={() => onEventSelect(event)}
              >
                {/* Event Image */}
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={event.image}
                    alt={event.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full border border-slate-200">
                    <span className="text-sm text-slate-700">
                      {event.category}
                    </span>
                  </div>
                  {event.isFree && (
                    <div className="absolute top-3 left-3 bg-green-500 text-white px-3 py-1 rounded-full text-sm shadow-lg">
                      FREE
                    </div>
                  )}
                </div>

                {/* Event Info */}
                <div className="p-5">
                  <h3 className="text-slate-900 text-xl mb-3">{event.name}</h3>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-slate-600">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">
                        {event.venue} • {event.location}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Calendar className="w-4 h-4" />
                      <span className="text-sm">
                        {event.date} • {event.time}
                      </span>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-2 mb-4">
                    <div
                      className={`flex items-center gap-1 px-3 py-1 rounded-full border ${crowdBadge.color} text-sm`}
                    >
                      <span>{crowdBadge.icon}</span>
                      <span>{crowdBadge.label}</span>
                    </div>
                    <div
                      className={`flex items-center gap-1 px-3 py-1 bg-slate-100 rounded-full text-sm ${getSafetyColor(
                        event.safetyScore
                      )}`}
                    >
                      <Shield className="w-4 h-4" />
                      <span>{event.safetyScore}%</span>
                    </div>
                  </div>

                  {/* Price & Register */}
                  <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                    <div>
                      {event.isFree ? (
                        <span className="text-green-600 text-lg">
                          Free Entry
                        </span>
                      ) : (
                        <div>
                          <span className="text-slate-900 text-xl">
                            ₹{event.price}
                          </span>
                          <span className="text-slate-500 text-sm ml-1">
                            / ticket
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventSelect(event);
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredEvents.length === 0 && (
          <div className="text-center py-16">
            <AlertCircle className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h3 className="text-slate-900 text-xl mb-2">No events found</h3>
            <p className="text-slate-600">
              Try adjusting your filters or search query
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
