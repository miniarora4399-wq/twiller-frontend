"use client";
import { useAuth } from "@/context/AuthContext";
import React, { useEffect, useState } from "react";
import LoadingSpinner from "../loading-spinner";
import Sidebar from "@/components/layout/Sidebar";
import RightSidebar from "./Rightsidebar";
import ProfilePage from "../ProfilePage";
import { useLanguage } from "@/context/LanguageContext";
import { TweetTranslationProvider, TweetTranslationPrompt } from "@/context/TweetTranslationContext";


const Mainlayout = ({ children }: any) => {
  const { user, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState("home");
  const [composeRequest, setComposeRequest] = useState(0);
  const { t } = useLanguage();

  useEffect(() => {
    if (!composeRequest || currentPage !== "home") return;
    const frame = window.requestAnimationFrame(() => {
      const input = document.querySelector<HTMLTextAreaElement>("[data-tweet-composer] textarea");
      input?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [composeRequest, currentPage]);


  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-4xl font-bold mb-4">X</div>
          <LoadingSpinner size="lg" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <>{children}</>;
  }

  return (
    <TweetTranslationProvider>
    <div className="min-h-screen bg-black text-white flex justify-center">
      <div className="w-20 sm:w-24 md:w-64 border-r border-gray-800">
        <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} onCompose={() => {
          setCurrentPage("home");
          setComposeRequest(value => value + 1);
        }} />
      </div>
      <main className="flex-1 max-w-2xl border-x border-gray-800">
        {currentPage !== "profile" && <TweetTranslationPrompt />}
        {currentPage ==="profile" ? <ProfilePage/> :children}
      </main>
      <div className="hidden lg:block w-80 p-4">
        <RightSidebar />
      </div>
      
    </div>
    </TweetTranslationProvider>
  );

    
};

export default Mainlayout;
