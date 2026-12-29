"use client";
import { useAuth } from "@/context/AuthContext";
import React, { useEffect, useState } from "react";
import { OPEN_TWEET } from "@/lib/feedEvents";
import LoadingSpinner from "../loading-spinner";
import Sidebar from "@/components/layout/Sidebar";
import RightSidebar from "./Rightsidebar";
import ProfilePage from "../ProfilePage";
import { useLanguage } from "@/context/LanguageContext";


const Mainlayout = ({ children }: any) => {
  const { user, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState("home");
  const { t } = useLanguage();
  useEffect(() => {
    const goHome = () => setCurrentPage("home");
    window.addEventListener(OPEN_TWEET, goHome);
    return () => window.removeEventListener(OPEN_TWEET, goHome);
  }, []);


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
    <div className="min-h-screen bg-black text-white flex justify-center">
      <div className="w-20 sm:w-24 md:w-64 border-r border-gray-800">
        <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      </div>
      <main className="flex-1 max-w-2xl border-x border-gray-800">
        {currentPage ==="profile" ? <ProfilePage/> :children}
      </main>
      <div className="hidden lg:block w-80 p-4">
        <RightSidebar />
      </div>
      
    </div>
  );

    
};

export default Mainlayout;
