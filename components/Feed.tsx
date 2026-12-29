import React, { useEffect, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { Card, CardContent } from "./ui/card";
import LoadingSpinner from "./loading-spinner";
import TweetCard from "./TweetCard";
import axiosInstance from "@/lib/axiosInstance";
import { useLanguage } from "@/context/LanguageContext";
import { completeTweetOpen, FEED_UPDATED, getPendingTweet, OPEN_TWEET } from "@/lib/feedEvents";

interface Tweet {
  id: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    verified?: boolean;
  };
  content: string;
  timestamp: string;
  likes: number;
  retweets: number;
  comments: number;
  liked?: boolean;
  retweeted?: boolean;
  image?: string;
}
const tweets: Tweet[] = [
  {
    id: "1",
    author: {
      id: "2",
      username: "elonmusk",
      displayName: "Elon Musk",
      avatar:
        "https://images.pexels.com/photos/2379005/pexels-photo-2379005.jpeg?auto=compress&cs=tinysrgb&w=400",
      verified: true,
    },
    content:
      "Just had an amazing conversation about the future of AI. The possibilities are endless!",
    timestamp: "2h",
    likes: 1247,
    retweets: 324,
    comments: 89,
    liked: false,
    retweeted: false,
  },
  {
    id: "2",
    author: {
      id: "3",
      username: "sarahtech",
      displayName: "Sarah Johnson",
      avatar:
        "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=400",
      verified: false,
    },
    content:
      "Working on some exciting new features for our app. Can't wait to share what we've been building! 🚀",
    timestamp: "4h",
    likes: 89,
    retweets: 23,
    comments: 12,
    liked: true,
    retweeted: false,
  },
  {
    id: "3",
    author: {
      id: "4",
      username: "designguru",
      displayName: "Alex Chen",
      avatar:
        "https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=400",
      verified: true,
    },
    content:
      "The new design system is finally complete! It took 6 months but the results are incredible. Clean, consistent, and accessible.",
    timestamp: "6h",
    likes: 456,
    retweets: 78,
    comments: 34,
    liked: false,
    retweeted: true,
    image:
      "https://images.pexels.com/photos/196645/pexels-photo-196645.jpeg?auto=compress&cs=tinysrgb&w=800",
  },
];
const Feed = () => {
  const [tweets, setTweets] = useState<any>([]);
  const [loading, setloading] = useState(false);
  const [targetTweet, setTargetTweet] = useState<string | null>(null);
  const { t } = useLanguage();
  useEffect(() => {
    let active = true;
    let inFlight = false;
    let pending = false;
    let loaded = false;
    const controller = new AbortController();
    const fetchTweets = async () => {
      if (!active) return;
      if (inFlight) {
        pending = true;
        return;
      }
      inFlight = true;
      if (!loaded) setloading(true);
      try {
        const res = await axiosInstance.get("/post", { signal: controller.signal });
        if (active && Array.isArray(res.data)) {
          setTweets(res.data);
          loaded = true;
        }
      } catch (error) {
        if (active) console.error("Unable to refresh feed", error);
      } finally {
        inFlight = false;
        if (active) {
          setloading(false);
          if (pending) {
            pending = false;
            void fetchTweets();
          }
        }
      }
    };
    const refresh = () => { void fetchTweets(); };
    const onOpenTweet = () => {
      setTargetTweet(getPendingTweet());
      refresh();
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    setTargetTweet(getPendingTweet());
    window.addEventListener(OPEN_TWEET, onOpenTweet);
    window.addEventListener(FEED_UPDATED, refresh);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const timer = window.setInterval(refreshWhenVisible, 15000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener(FEED_UPDATED, refresh);
      window.removeEventListener(OPEN_TWEET, onOpenTweet);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);
  useEffect(() => {
    if (!targetTweet || loading) return;
    const card = document.getElementById(`tweet-${targetTweet}`);
    if (!card) return;
    card.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    card.focus({ preventScroll: true });
    completeTweetOpen(targetTweet);
    setTargetTweet(null);
  }, [targetTweet, tweets, loading]);

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 bg-black/90 backdrop-blur-md border-b border-gray-800 z-10">
        <div className="px-4 py-3">
          <h1 className="text-xl font-bold text-white">{t("home")}</h1>
        </div>

        <Tabs defaultValue="foryou" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-transparent border-b border-gray-800 rounded-none h-auto">
            <TabsTrigger
              value="foryou"
              className="data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:border-b-1 data-[state=active]:border-blue-100 data-[state=active]:rounded-none text-gray-400 hover:bg-gray-900/50 py-4 font-semibold"
            >
              {t("forYou")}
            </TabsTrigger>
            <TabsTrigger
              value="following"
              className="data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:border-b-1 data-[state=active]:border-blue-100 data-[state=active]:rounded-none text-gray-400 hover:bg-gray-900/50 py-4 font-semibold"
            >
              {t("following")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="divide-y divide-gray-800">
        {loading ? (
          <Card className="bg-black border-none">
            <CardContent className="py-12 text-center">
              <div className="text-gray-400 mb-4">
                <LoadingSpinner size="lg" className="mx-auto mb-4" />
                <p>Loading tweets...</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          tweets.map((tweet: any) => (
            <div key={tweet._id} id={`tweet-${tweet._id}`} tabIndex={-1} className="scroll-mt-20">
              <TweetCard tweet={tweet} />
            </div>
          ))
        )}
        {tweets.map(
          (tweet: any) =>
            tweet.audioUrl && (
              <div key={`audio-${tweet._id}`} className="mt-3 rounded-lg border p-3">
                <p className="mb-2 font-semibold">🎙️ Audio Tweet</p>
                <audio controls className="w-full mt-2">
                  <source
                    src={
                      tweet.audio.startsWith("http")
                        ? tweet.audioUrl
                        : `http://localhost:5000${tweet.audio}`
                    }
                    type="audio/mpeg"
                  />
                  Your browser does not support the audio element.
                </audio>
              </div>
            )
        )}
      </div>
    </div>
  );
};

export default Feed;
