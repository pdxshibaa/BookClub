import React, { useState, useEffect, useMemo } from 'react';
import { HashRouter, Routes, Route, Link, useParams, useNavigate, Navigate } from 'react-router-dom';
import { db, auth } from './firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy, getDoc, where, getDocs } from 'firebase/firestore';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import './App.css';
import shibaLogo from './assets/shiba-books-logo.png';

const CLUBS = [
  { 
    id: 'angelas', 
    name: "Angela's Book Club",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1uVwfBjOxbpjiKBwH7-Rfakkgr3lu-krG3EcdzrMEmW4/export?format=csv"
  },
  { 
    id: 'um-pdx', 
    name: "U-M Club of PDX",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1muayA4NBsVt1t9WEX9GAAnkVpQN5-RJOdb3eJPHlIrM/export?format=csv"
  },
  { 
    id: 'peggys', 
    name: "Peggy's Books",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1aiot7Ht3RfslIlLefEc5FnY5NXZKyd_KWqRj8hKRqxI/export?format=csv"
  },
  {
    id: 'keshet-kin',
    name: "Keshet Kin",
    sheetUrl: ""
  }
];

const NYT_API_KEY = import.meta.env.VITE_NYT_API_KEY;
const GOOGLE_BOOKS_API_KEY = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY;
const SHIBA_LOGO_URL = shibaLogo;

// Helper to parse date safely for Safari/iOS
const parseDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return new Date(0);
  
  const trimmedDateStr = dateStr.trim();

  // Attempt 1: "Month Year" or "Mon-YY" (e.g., "January 2025", "Jan-26")
  const monthYearMatch = trimmedDateStr.match(/^([a-zA-Z]+)[^0-9]*(\d{2,4})$/i);
  if (monthYearMatch) {
    const monthName = monthYearMatch[1].toLowerCase().substring(0, 3);
    let year = parseInt(monthYearMatch[2], 10);

    if (year < 100) {
      year = (year < 70) ? (2000 + year) : (1900 + year);
    }

    const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    
    if (months[monthName] !== undefined && !isNaN(year)) {
      return new Date(year, months[monthName], 1);
    }
  }

  // Attempt 2: "MM/YYYY" or "MM-YYYY" (e.g., "01/2025", "1-2025")
  const numericMonthYearMatch = trimmedDateStr.match(/^(\d{1,2})[\/-](\d{4})$/);
  if (numericMonthYearMatch) {
    const month = parseInt(numericMonthYearMatch[1], 10) - 1; // month is 0-indexed
    const year = parseInt(numericMonthYearMatch[2], 10);
    if (month >= 0 && month < 12 && year > 1900) {
        return new Date(year, month, 1);
    }
  }

  // Attempt 3: Fallback to standard parser for formats like "YYYY-MM-DD", "MM/DD/YYYY", "Month DD, YYYY"
  const date = new Date(trimmedDateStr);
  if (!isNaN(date.getTime()) && date.getFullYear() > 1900) {
    return date;
  }
  
  return new Date(0); // Return epoch if all parsing fails
};

// Inject global styles for the Shiba theme
const GlobalStyles = () => (
  <style>{`
    body {
      background-color: #ffffff; /* White background */
      color: #333333;
    }
    h1, h2, h3 {
      color: #4a148c !important; /* Purple */
    }
    .tab-btn {
      border: 1px solid #663399 !important;
      color: #663399 !important;
      background: white !important;
    }
    .tab-btn.active {
      background-color: #663399 !important;
      color: white !important;
    }
    .action-btn {
      background-color: #663399 !important;
    }
    .action-btn.btn-suggest {
      background-color: #8e44ad !important;
      color: white !important;
    }
    .club-card {
      background-color: white;
      transition: transform 0.2s, background-color 0.2s;
    }
    .club-card:hover {
      background-color: #f3e5f5 !important;
      transform: translateY(-5px);
    }
  `}</style>
);

const LandingPage = () => {
  return (
    <div className="app-container" style={{ textAlign: 'center', padding: '30px 20px' }}>
      <h1 style={{ marginBottom: '10px' }}>Welcome to the Book Club Portal</h1>
      <img src={SHIBA_LOGO_URL} alt="Shiba Books Logo" style={{ width: '120px', marginBottom: '5px' }} />
      <p style={{ fontSize: '1.2rem', marginBottom: '20px' }}>Please select a book club to visit:</p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap', marginBottom: '60px' }}>
        {CLUBS.map(club => (
          <Link key={club.id} to={`/club/${club.id}`} style={{ textDecoration: 'none' }}>
            <div className="club-card" style={{ 
              border: '1px solid #ddd', 
              borderRadius: '12px', 
              padding: '30px', 
              width: '220px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              cursor: 'pointer',
              color: '#333'
            }}>
              <h3 style={{ marginTop: 0 }}>{club.name}</h3>
              <span style={{ color: '#663399', fontWeight: 'bold' }}>Enter Club →</span>
            </div>
          </Link>
        ))}
      </div>

      <div style={{ 
        maxWidth: '800px', 
        margin: '0 auto', 
        textAlign: 'center', 
        backgroundColor: '#f3e5f5', 
        padding: '20px', 
        borderRadius: '16px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
        border: '1px solid #f0f0f0',
        lineHeight: '1.8',
        color: '#444',
        fontSize: '0.75rem'
      }}>
        <h2 style={{ color: '#4a148c', marginTop: 0, borderBottom: '2px solid #663399', paddingBottom: '5px', display: 'inline-block', marginBottom: '10px' }}>About the Book Club Portal</h2>
        <p>I designed the Book Club Portal so my local book club could use to help choose new books and remember the books we’ve read. I can’t predict every issue that may arise, and addressing issues may take time, so please use this site with that in mind. All books, lists, and suggestions are created by the book clubs and their members. They reflect the interests of those people only and are not endorsements by me or by other users of the site.</p>
        <p>If something breaks or could be better, or you have a book club to add to the portal, I’m glad to hear about it.</p>
        <p style={{ fontWeight: 'bold', color: '#663399', fontSize: '1.1rem', marginTop: '10px' }}>Happy reading. 🐕</p>
      </div>
    </div>
  );
};

const BookClub = () => {
  const { clubId } = useParams();
  const navigate = useNavigate();
  const club = CLUBS.find(c => c.id === clubId);
  const isPeggys = clubId === 'peggys';

  // State for books and UI
  const [user, setUser] = useState(null); // Logged in user
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminClubs, setAdminClubs] = useState([]);

  const [activeTab, setActiveTab] = useState(isPeggys ? 'peggys_list' : 'scheduled'); // 'read', 'suggested', 'search'
  const [sortOrder, setSortOrder] = useState(isPeggys ? 'title_asc' : 'date_asc'); // 'date_desc', 'date_asc', 'author_asc'
  const [searchQuery, setSearchQuery] = useState('');
  const [filterQuery, setFilterQuery] = useState(''); // Search within lists
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // State for books (synced with Firebase)
  const [myBooks, setMyBooks] = useState([]);

  // Redirect if invalid club
  useEffect(() => {
    if (!club) navigate('/');
  }, [club, navigate, clubId]);

  // Helper to check if user is admin
  const isAdmin = (currentUser) => {
    return currentUser && adminClubs.includes(clubId);
  };

  // Helper to determine Firestore collection based on club
  const getCollectionRef = () => {
    if (!db) {
      console.error("Firestore 'db' is not initialized.");
      throw new Error("Firestore not initialized");
    }
    return collection(db, "clubs", clubId, "books");
  };

  // 1. Listen for Authentication State Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.email) {
        try {
          // Fetch admin permissions from 'admins' collection
          // 1. Try querying for 'email' field (New method)
          const q = query(collection(db, "admins"), where("email", "==", currentUser.email.toLowerCase()));
          const querySnapshot = await getDocs(q);
          
          if (!querySnapshot.empty) {
            const data = querySnapshot.docs[0].data();
            const clubs = Array.isArray(data.clubs) ? data.clubs : [];
            setAdminClubs(clubs.map(c => String(c).trim()));
          } else {
            // 2. Fallback: Check if document ID is the email (Legacy method)
            const adminRef = doc(db, "admins", currentUser.email.toLowerCase());
            const docSnap = await getDoc(adminRef);
            if (docSnap.exists()) {
              const data = docSnap.data();
              const clubs = Array.isArray(data.clubs) ? data.clubs : [];
              setAdminClubs(clubs.map(c => String(c).trim()));
            } else {
              setAdminClubs([]);
            }
          }
        } catch (error) {
          console.error("Error fetching admin permissions:", error);
          setAdminClubs([]);
        }
      } else {
        setAdminClubs([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Listen for Real-time Data from Firestore
  useEffect(() => {
    if (!clubId) return;
    if (!db) return; // Prevent crash if db is missing

    let unsubscribe = () => {};
    try {
      const q = query(getCollectionRef(), orderBy("sortDate", "desc"));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const booksData = snapshot.docs.map(doc => ({
          ...doc.data(),
          key: doc.id // Use Firestore ID as key
        }));
        setMyBooks(booksData);
      });
    } catch (error) {
      console.error("Error setting up Firestore listener:", error);
    }
    return () => unsubscribe();
  }, [clubId]);

  // Reset sort order to sensible defaults when tab changes
  useEffect(() => {
    if (activeTab === 'scheduled') {
      setSortOrder('date_asc'); // Default: Oldest/Earliest first for scheduled
    } else if (activeTab === 'peggys_list') {
      setSortOrder('title_asc');
    } else {
      setSortOrder('date_desc'); // Default: Newest/Most Recent first for others
    }
  }, [activeTab]);

  // Handle Login
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setShowLogin(false);
      setEmail('');
      setPassword('');
    } catch (error) {
      alert("Login failed: " + error.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // Reusable search function
  const executeSearch = async (queryText) => {
    if (!queryText || !queryText.trim()) return;
    
    setIsLoading(true);
    setActiveTab('search');
    setSearchResults([]);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // Increase to 15 seconds

    const apiKeyParam = GOOGLE_BOOKS_API_KEY ? `&key=${GOOGLE_BOOKS_API_KEY}` : '';
    try {
      const response = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(queryText)}&maxResults=40&printType=books${apiKeyParam}`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error("Please wait a moment and try again.");
        }
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      // Map Google Books result to our app's format
      const formattedBooks = (data.items || []).map(item => {
        const title = item.volumeInfo.title;
        const authors = item.volumeInfo.authors || ['Unknown'];
        const authorString = authors.join(' ');

        // Extract ISBN
        let isbn = null;
        if (item.volumeInfo.industryIdentifiers) {
           const identifier = item.volumeInfo.industryIdentifiers.find(id => id.type === 'ISBN_13') || 
                              item.volumeInfo.industryIdentifiers.find(id => id.type === 'ISBN_10');
           if (identifier) isbn = identifier.identifier;
        }

        return {
          key: item.id,
          title: title,
          author_name: authors,
          coverUrl: item.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:'),
          isbn: isbn,
          goodreadsLink: `https://www.goodreads.com/search?q=${encodeURIComponent(title + ' ' + authorString)}`,
          wcclsLink: `https://wccls.bibliocommons.com/v2/search?query=${encodeURIComponent(title + ' ' + authorString)}&searchType=smart`,
          multcolibLink: `https://multcolib.bibliocommons.com/v2/search?query=${encodeURIComponent(title + ' ' + authorString)}&searchType=smart`
        };
      });

      setSearchResults(formattedBooks);
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error("Search timed out:", error);
        alert("The book search timed out. Please try again.");
      } else {
        console.error("Error fetching books:", error);
        alert(`Failed to search books: ${error.message}`);
      }
      setSearchResults([]); // Clear previous results on error
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  // Search Google Books API (Form Submit)
  const handleSearch = async (e) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  // Quick Search Handler
  const handleQuickSearch = (term) => {
    setSearchQuery(term); // Update UI input
    executeSearch(term);
  };

  // Fetch NYT Bestseller List
  const fetchNYTList = async (listName) => {
    if (!NYT_API_KEY || NYT_API_KEY === "YOUR_NYT_API_KEY_HERE") {
      alert("To view real NYT Bestsellers, you need an API Key.\n1. Go to developer.nytimes.com\n2. Create an account & App\n3. Copy the 'API Key' (not App ID) and paste it into src/App.jsx");
      return;
    }

    setIsLoading(true);
    setActiveTab('search');

    try {
      const response = await fetch(`https://api.nytimes.com/svc/books/v3/lists/current/${listName}.json?api-key=${NYT_API_KEY.trim()}`);
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      const formattedBooks = (data.results?.books || []).map(item => ({
        key: item.primary_isbn13 || item.primary_isbn10 || item.title,
        title: item.title,
        author_name: [item.author],
        coverUrl: item.book_image || `https://covers.openlibrary.org/b/isbn/${item.primary_isbn13}-M.jpg`,
        isbn: item.primary_isbn13,
        goodreadsLink: `https://www.goodreads.com/search?q=${encodeURIComponent(item.title + ' ' + item.author)}`,
        wcclsLink: `https://wccls.bibliocommons.com/v2/search?query=${encodeURIComponent(item.title + ' ' + item.author)}&searchType=smart`,
        multcolibLink: `https://multcolib.bibliocommons.com/v2/search?query=${encodeURIComponent(item.title + ' ' + item.author)}&searchType=smart`
      }));

      setSearchResults(formattedBooks);
    } catch (error) {
      console.error("Error fetching NYT list:", error);
      alert(`Failed to fetch NYT Bestsellers: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Action: Add book to Firestore
  const addBookToFirebase = async (book, status = 'suggested') => {
    if (isPeggys && !isAdmin(user)) {
      alert("Only admins can add to Peggy's Books.");
      return;
    }

    if (status !== 'suggested' && !isAdmin(user)) {
      alert("Only admins can add to this list.");
      return;
    }

    const confirmMsg = `You are adding "${book.title}" to the ${status} list for:\n\n📘 ${club.name}\n\nIs this the correct club?`;
    if (window.confirm(confirmMsg)) {
      let displayDate = status === 'read' ? new Date().toLocaleDateString() : '';
      let sortDate = new Date().toISOString();
      let proposer = (user && user.email) ? user.email.split('@')[0] : 'Guest';
      let comments = '';

      // Always prompt for details
      const inputDate = window.prompt("Enter Month/Year (e.g. 'January 2025'):", displayDate);
      if (inputDate !== null) {
        displayDate = inputDate;
        const parsed = parseDate(displayDate);
        if (parsed.getTime() !== new Date(0).getTime()) {
          sortDate = parsed.toISOString();
        }
      }

      const inputProposer = window.prompt("Enter Proposer Name:", proposer);
      if (inputProposer !== null) proposer = inputProposer;

      if (clubId === 'um-pdx' && status === 'suggested') {
        const selection = window.prompt(
          "Choose category (Type 1 or 2):\n1. Michigan author or setting\n2. PNW author or setting",
          "1"
        );
        if (selection !== null) {
          if (selection.trim() === '1' || selection.toLowerCase().includes('michigan')) {
            comments = "Michigan author or setting";
          } else if (selection.trim() === '2' || selection.toLowerCase().includes('pnw')) {
            comments = "PNW author or setting";
          } else {
            comments = selection;
          }
        }
      } else {
        const inputComments = window.prompt("Enter Comments:", "");
        if (inputComments !== null) comments = inputComments;
      }

      try {
        await addDoc(getCollectionRef(), {
          title: book.title,
          author_name: book.author_name,
          coverUrl: book.coverUrl || null,
          isbn: book.isbn || null,
          status: status,
          sortDate: sortDate,
          displayDate: displayDate,
          proposer: proposer,
          comments: comments,
          goodreadsLink: `https://www.goodreads.com/search?q=${encodeURIComponent(book.title + ' ' + (Array.isArray(book.author_name) ? book.author_name.join(' ') : book.author_name))}`,
          wcclsLink: `https://wccls.bibliocommons.com/v2/search?query=${encodeURIComponent(book.title + ' ' + (Array.isArray(book.author_name) ? book.author_name.join(' ') : book.author_name))}&searchType=smart`,
          multcolibLink: `https://multcolib.bibliocommons.com/v2/search?query=${encodeURIComponent(book.title + ' ' + (Array.isArray(book.author_name) ? book.author_name.join(' ') : book.author_name))}&searchType=smart`,
          attemptedV2: !!book.coverUrl // If we already have a cover, don't fetch again
        });
        alert("Book added!");
        setActiveTab(status);
        setSearchQuery('');
        setFilterQuery('');
      } catch (e) {
        console.error("Error adding book: ", e);
        alert("Error adding book.");
      }
    } else {
      alert("Action cancelled.\n\nIf you are in the wrong club, please click '← Back to Clubs' at the top left to return to the main menu.");
    }
  };

  // Action: Edit book details (Admin only)
  const editBook = async (book) => {
    if (!user || !isAdmin(user)) return;

    const newDisplayDate = window.prompt("Edit Date (Month/Year):", book.displayDate || "");
    if (newDisplayDate === null) return;

    const newProposer = window.prompt("Edit Proposer:", book.proposer || "");
    if (newProposer === null) return;

    const newComments = window.prompt("Edit Comments:", book.comments || "");
    if (newComments === null) return;

    let newSortDate = book.sortDate;
    let newStatus = book.status;

    if (newDisplayDate !== book.displayDate) {
      const parsed = parseDate(newDisplayDate);
      if (parsed.getTime() !== new Date(0).getTime()) {
        newSortDate = parsed.toISOString();
        // If a suggested book gets a date, move it to scheduled
        if (book.status === 'suggested') {
          newStatus = 'scheduled';
        }
      }
    }

    try {
      const bookRef = doc(getCollectionRef(), book.key);
      const updateData = {
        displayDate: newDisplayDate,
        proposer: newProposer,
        comments: newComments,
        sortDate: newSortDate
      };

      // Only update status if it actually changed (e.g. suggested -> scheduled).
      // This prevents overwriting 'read' status if the local book data is stale.
      if (newStatus !== book.status) {
        updateData.status = newStatus;
      }

      await updateDoc(bookRef, updateData);
    } catch (e) {
      console.error("Error updating book: ", e);
      alert("Error updating book.");
    }
  };

  // Action: Delete book
  const removeBook = async (bookKey) => {
    if (!user || !isAdmin(user)) return;
    if (window.confirm("Are you sure you want to delete this book?")) {
      await deleteDoc(doc(getCollectionRef(), bookKey));
    }
  };

  // Action: Update status of past scheduled books (Admin only)
  const updateBookStatuses = async () => {
    if (!user || !isAdmin(user)) return;

    const now = new Date();
    // Start of the current month
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const booksToUpdate = myBooks.filter(book => {
      if (book.status !== 'scheduled' || !book.sortDate) return false;
      const bookDate = new Date(book.sortDate);
      // Check if book date is strictly before the start of the current month
      return bookDate < currentMonthStart;
    });

    if (booksToUpdate.length === 0) {
      alert("No past scheduled books found to update.");
      return;
    }

    if (window.confirm(`Found ${booksToUpdate.length} scheduled books from past months.\nMove them to 'Read'?`)) {
      setIsLoading(true);
      try {
        const updatePromises = booksToUpdate.map(book => {
          const bookRef = doc(getCollectionRef(), book.key);
          return updateDoc(bookRef, { status: 'read' });
        });
        
        await Promise.all(updatePromises);
        alert(`Successfully updated ${booksToUpdate.length} books.`);
      } catch (e) {
        console.error("Error updating statuses: ", e);
        alert("Error updating statuses.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Action: Migrate data from Google Sheet to Firebase (Admin only)
  const migrateFromGoogleSheet = async () => {
    if (!user || !isAdmin(user)) return;
    if (!club.sheetUrl) {
      alert("No Google Sheet configured for this club.");
      return;
    }
    if (!window.confirm("Import new books from Google Sheet?")) return;

    setIsLoading(true);
    try {
      const res = await fetch(club.sheetUrl);
      const text = await res.text();
      const allRows = text.split('\n');
      if (allRows.length < 2) throw new Error("No data found");

      const headers = allRows[0].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(h => h.replace(/^"|"$/g, '').trim().toLowerCase());
      
      // Identify columns
      const titleIdx = headers.findIndex(h => h.includes('title') || h.includes('book'));
      const authorIdx = headers.findIndex(h => h.includes('author'));
      const dateIdx = headers.findIndex(h => h.includes('month') || h.includes('read') || h.includes('year'));
      const proposerIdx = headers.findIndex(h => h.includes('proposer') || h.includes('host'));
      const isbnIdx = headers.findIndex(h => h.includes('isbn'));
      const commentsIdx = headers.findIndex(h => h.includes('comment') || h.includes('note'));

      // Fallback indices if headers aren't found (assuming standard order: Title, Author, ISBN, Proposer, Month, Comments)
      const tI = titleIdx !== -1 ? titleIdx : 0;
      const aI = authorIdx !== -1 ? authorIdx : 1;

      let count = 0;
      const batchPromises = [];
      
      // Create a Set of existing titles to check for duplicates (case-insensitive)
      const existingTitles = new Set(myBooks.map(b => b.title.toLowerCase().trim()));

      for (let i = 1; i < allRows.length; i++) {
        const row = allRows[i];
        const cols = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim());
        if (cols.length <= Math.max(tI, aI)) continue;

        const title = cols[tI];
        const author = cols[aI];
        if (!title) continue;

        // Check if title already exists
        const normalizedTitle = title.toLowerCase().trim();
        if (existingTitles.has(normalizedTitle)) {
          continue;
        }
        // Add to set to prevent duplicates within the same import batch
        existingTitles.add(normalizedTitle);

        const monthYear = dateIdx !== -1 ? (cols[dateIdx] || '') : '';
        const proposer = proposerIdx !== -1 ? (cols[proposerIdx] || '') : '';
        const isbn = isbnIdx !== -1 ? cols[isbnIdx] : null;
        const comments = commentsIdx !== -1 ? cols[commentsIdx] : '';
        
        let dateObj = parseDate(monthYear);
        let status = 'read';
        
        // If just a year is listed (e.g. "2024"), or if date parsing fails, treat as suggested
        if (/^\d{4}$/.test(monthYear.trim()) || dateObj.getTime() === new Date(0).getTime() || isNaN(dateObj.getTime())) {
          status = 'suggested';
        } else if (dateObj >= new Date(new Date().getFullYear(), new Date().getMonth(), 1)) {
          status = 'scheduled';
        }
        // Add slight time offset to preserve order
        dateObj.setTime(dateObj.getTime() + i * 1000);

        const bookData = {
          title: title,
          author_name: [author],
          isbn: isbn,
          coverUrl: null,
          status: status,
          sortDate: dateObj.toISOString(),
          displayDate: monthYear,
          proposer: proposer,
          comments: comments,
          goodreadsLink: `https://www.goodreads.com/search?q=${encodeURIComponent(title + ' ' + author)}`,
          wcclsLink: `https://wccls.bibliocommons.com/v2/search?query=${encodeURIComponent(title + ' ' + author)}&searchType=smart`,
          multcolibLink: `https://multcolib.bibliocommons.com/v2/search?query=${encodeURIComponent(title + ' ' + author)}&searchType=smart`,
          attemptedV2: false
        };

        batchPromises.push(addDoc(getCollectionRef(), bookData));
        count++;
      }

      await Promise.all(batchPromises);
      alert(count > 0 ? `Successfully imported ${count} new books!` : "No new books found to import.");
    } catch (err) {
      console.error("Migration failed", err);
      alert("Migration failed: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter books based on active tab
  const displayBooks = useMemo(() => {
    let books = [];
    
    if (activeTab === 'search') {
      return searchResults;
    }

    if (isPeggys) {
      // Peggy's Club: Show all books in one list
      books = myBooks.filter(b => {
        if (!b) return false;
        const title = b.title ? b.title.toLowerCase() : '';
        const author = Array.isArray(b.author_name) 
          ? b.author_name.join(' ').toLowerCase() 
          : String(b.author_name || '').toLowerCase();
        const query = filterQuery.toLowerCase();
        return title.includes(query) || author.includes(query);
      });
    } else {
      // Filter by status and local search query
      books = myBooks.filter(b => {
        if (!b) return false;
        const matchesStatus = b.status === activeTab;
        const title = b.title ? b.title.toLowerCase() : '';
        const author = Array.isArray(b.author_name) 
          ? b.author_name.join(' ').toLowerCase() 
          : String(b.author_name || '').toLowerCase();
        const query = filterQuery.toLowerCase();
        
        return matchesStatus && (title.includes(query) || author.includes(query));
      });
    }

    // Apply Sorting
    books.sort((a, b) => {
      if (sortOrder === 'date_desc') {
        // Most Recent First
        return (new Date(b.sortDate || 0) - new Date(a.sortDate || 0));
      } else if (sortOrder === 'date_asc') {
        // Oldest First (More recent last)
        return (new Date(a.sortDate || 0) - new Date(b.sortDate || 0));
      } else if (sortOrder === 'author_asc') {
        // Alphabetical by Author
        const authorA = Array.isArray(a.author_name) ? a.author_name.join(' ') : (a.author_name || '');
        const authorB = Array.isArray(b.author_name) ? b.author_name.join(' ') : (b.author_name || '');
        return authorA.localeCompare(authorB);
      } else if (sortOrder === 'title_asc') {
        // Alphabetical by Title
        return (a.title || '').localeCompare(b.title || '');
      }
      return 0;
    });

    return books;
  }, [activeTab, searchResults, isPeggys, myBooks, filterQuery, sortOrder]);

  if (!club) {
    return <div className="app-container" style={{textAlign: 'center', padding: '50px'}}>Loading club or redirecting...</div>;
  }

  if (!db) {
    return (
      <div className="app-container" style={{textAlign: 'center', padding: '50px', color: 'red'}}>
        <h2>Configuration Error</h2>
        <p>Firebase Database (db) is not initialized.</p>
        <p>Please check your <code>firebase.js</code> file and console logs.</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', alignItems: 'center' }}>
          {isAdmin(user) ? (
            <button onClick={() => navigate('/')} style={{ cursor: 'pointer', background: 'none', border: 'none', color: '#555', fontSize: '1rem' }}>
              ← Back to Portal
            </button>
          ) : (
            <div />
          )}
          {user ? (
            <div style={{ fontSize: '0.9rem' }}>
              Logged in as {user.email} 
              {isAdmin(user) && (
                <>
                  <button onClick={updateBookStatuses} title="Move past scheduled books to 'Read'" style={{ marginLeft: '10px', cursor: 'pointer', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', padding: '2px 8px' }}>
                    Update Statuses
                  </button>
                  <button onClick={migrateFromGoogleSheet} style={{ marginLeft: '10px', cursor: 'pointer', backgroundColor: '#e67e22', color: 'white', border: 'none', borderRadius: '4px', padding: '2px 8px' }}>
                    Import CSV
                  </button>
                </>
              )}
              <button onClick={handleLogout} style={{ marginLeft: '10px', cursor: 'pointer' }}>Logout</button>
            </div>
          ) : (
            <button onClick={() => setShowLogin(!showLogin)} style={{ cursor: 'pointer' }}>Admin Login</button>
          )}
        </div>

        {showLogin && !user && (
          <form onSubmit={handleLogin} style={{ marginBottom: '20px', padding: '15px', background: '#f0f0f0', borderRadius: '8px' }}>
            <input 
              type="email" 
              placeholder="Email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              style={{ marginRight: '10px', padding: '5px' }}
            />
            <input 
              type="password" 
              placeholder="Password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              style={{ marginRight: '10px', padding: '5px' }}
            />
            <button type="submit" style={{ padding: '5px 10px' }}>Login</button>
          </form>
        )}

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <img 
            src={SHIBA_LOGO_URL} 
            alt="Shiba Books Logo" 
            style={{ width: '80px', height: '80px', objectFit: 'contain' }} 
          />
          <h1 style={{ margin: '10px 0' }}>{club.name}</h1>
          <p style={{ color: '#666' }}>
            {isPeggys 
              ? <>My cousin Peggy loved to read and introduced many people to good books.<br />When I need a good book, I can always find one on her list.</>
              : "Scheduled books, extra/suggested books, and books we've read."}
          </p>
        </div>

      </header>

      {/* Search Section */}
      <form onSubmit={handleSearch} className="search-section">
        <input 
          type="text" 
          className="search-input"
          placeholder="Search Google Books... add to our list"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <button type="submit" className="search-btn" disabled={isLoading}>
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Quick Search Buttons */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {clubId === 'um-pdx' ? (
          <>
            <a href="https://michigantoday.umich.edu/alumni/books" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">〽️ Michigan Today Books</a>
            <a href="https://press.uchicago.edu/ucp/books/affiliations/af16142424.html" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">📚 UChicago Press (UM)</a>
            <a href="https://lsa.umich.edu/writers/alumni-friends/alumni-books.html" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">🎓 LSA Alumni Books</a>
            <a href="https://alumni.umich.edu/?taxonomy=notable-alumni-category&term=writers-poets" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">✍️ Notable Alumni Writers</a>
            <div style={{ flexBasis: '100%', height: 0 }}></div>
            <a href="https://wccls.bibliocommons.com/v2/list/display/1303184917/1933421229" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">🌲 Local PNW Books</a>
            <a href="https://www.eugenecascadescoast.org/blog/post/books/" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">🏔️ Eugene/Cascades Books</a>
          </>
        ) : clubId === 'keshet-kin' ? (
          <>
            <a href="https://pflag.org/resource/transgender-reading-list-for-adults/" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">🏳️‍⚧️ PFLAG Reading List</a>
            <a href="https://wpath.org/resources/recommended-reading/" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">📚 WPATH Recommended</a>
            <a href="https://www.nsvrc.org/blog_post/library-transgender-nonbinary-and-intersex-booklist/" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">📖 NSVRC Booklist</a>
            <a href="https://chipublib.bibliocommons.com/v2/list/display/204842963/2139011249" target="_blank" rel="noopener noreferrer" className="tab-btn tab-btn-external">🏙️ Chicago Public Lib List</a>
          </>
        ) : (
          <>
            <button onClick={() => fetchNYTList('combined-print-and-e-book-fiction')} className="tab-btn tab-btn-external">🏆 Browse NYT Fiction</button>
            <button onClick={() => fetchNYTList('combined-print-and-e-book-nonfiction')} className="tab-btn tab-btn-external">🏆 Browse NYT Non-Fiction</button>
            <button onClick={() => fetchNYTList('trade-fiction-paperback')} className="tab-btn tab-btn-external">📖 Browse NYT Book Club Picks</button>
            <button onClick={() => handleQuickSearch('subject:mystery')} className="tab-btn tab-btn-external">🕵️ Browse Mystery</button>
            <button onClick={() => handleQuickSearch('subject:biography')} className="tab-btn tab-btn-external">👤 Browse Biographies</button>
          </>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="tabs">
        {isPeggys ? (
          <button 
            className={`tab-btn ${activeTab !== 'search' ? 'active' : ''}`}
            onClick={() => setActiveTab('peggys_list')}
          >
            Peggy's Book List ({myBooks.length})
          </button>
        ) : (
          <>
            <button 
              className={`tab-btn ${activeTab === 'scheduled' ? 'active' : ''}`}
              onClick={() => setActiveTab('scheduled')}
            >
              Scheduled 📅 Books ({myBooks.filter(b => b.status === 'scheduled').length})
            </button>
            <button 
              className={`tab-btn ${activeTab === 'suggested' ? 'active' : ''}`}
              onClick={() => setActiveTab('suggested')}
            >
              💡 Suggested and Extras ({myBooks.filter(b => b.status === 'suggested').length})
            </button>
            <button 
              className={`tab-btn ${activeTab === 'read' ? 'active' : ''}`}
              onClick={() => setActiveTab('read')}
            >
              📚Books We've Read ({myBooks.filter(b => b.status === 'read').length})
            </button>
          </>
        )}
        {(searchResults.length > 0 || activeTab === 'search') && (
          <button 
            className={`tab-btn ${activeTab === 'search' ? 'active' : ''}`}
            onClick={() => setActiveTab('search')}
          >
            🔍 Search Results
          </button>
        )}
      </div>

      {/* Local Filter Input (Only show when not searching API) */}
      {activeTab !== 'search' && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '20px', maxWidth: '600px', margin: '0 auto 2rem auto' }}>
          <input 
            type="text" 
            className="filter-input"
            placeholder={isPeggys ? "Filter Peggy's books..." : `Filter ${activeTab} books...`}
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            style={{ margin: 0, flex: 1 }}
          />
          <select 
            value={sortOrder} 
            onChange={(e) => setSortOrder(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #ccc', backgroundColor: 'white', cursor: 'pointer' }}
          >
            <option value="date_desc">Most Recent First</option>
            <option value="date_asc">Oldest First</option>
            <option value="author_asc">Author (A-Z)</option>
            <option value="title_asc">Title (A-Z)</option>
          </select>
        </div>
      )}

      {/* Book Grid */}
      <div className="book-grid">
        {displayBooks.length === 0 ? (
          <div className="empty-state">
            {activeTab === 'search' 
              ? (isLoading ? "Searching..." : "No results found. Try a different search.")
              : "No books in this list yet."}
          </div>
        ) : (
          displayBooks.map((book) => (
            <div key={book.key} className="book-card">
              <div className="book-info">
                <h3 className="book-title">{book.title}</h3>
                <p className="book-author">
                  {book.author_name ? (Array.isArray(book.author_name) ? book.author_name.join(', ') : book.author_name) : 'Unknown Author'}
                </p>
                
                {book.displayDate && (
                  <p className={`book-date ${book.status === 'scheduled' ? 'highlight' : ''}`}>
                    📅 {book.displayDate}
                  </p>
                )}
                {book.proposer && (
                  <p className="book-meta">👤 Proposed by: {book.proposer}</p>
                )}
                {book.comments && (
                  <p className="book-comments">"{book.comments}"</p>
                )}
                {book.goodreadsLink && (
                  <a href={book.goodreadsLink} target="_blank" rel="noopener noreferrer" className="book-link" style={{ display: 'block', marginTop: '0.5rem' }}>View on Goodreads →</a>
                )}
                {(book.wcclsLink || book.title) && (
                  <a href={book.wcclsLink || `https://wccls.bibliocommons.com/v2/search?query=${encodeURIComponent(book.title + (book.author_name ? ' ' + (Array.isArray(book.author_name) ? book.author_name.join(' ') : book.author_name) : ''))}&searchType=smart`} target="_blank" rel="noopener noreferrer" className="book-link">View on WCCLS →</a>
                )}
                {(book.multcolibLink || book.title) && (
                  <a href={book.multcolibLink || `https://multcolib.bibliocommons.com/v2/search?query=${encodeURIComponent(book.title + (book.author_name ? ' ' + (Array.isArray(book.author_name) ? book.author_name.join(' ') : book.author_name) : ''))}&searchType=smart`} target="_blank" rel="noopener noreferrer" className="book-link">View on MultCoLib →</a>
                )}
                
                <div className="actions">
                  {activeTab === 'search' && (
                    <>
                      {isPeggys ? (
                        isAdmin(user) && (
                          <button className="action-btn btn-suggest" onClick={() => addBookToFirebase(book, 'peggys_list')}>
                            + Add to List
                          </button>
                        )
                      ) : (
                        <>
                          <button className="action-btn btn-suggest" onClick={() => addBookToFirebase(book, 'suggested')}>
                            + Add to Suggestions
                          </button>
                          {isAdmin(user) && (
                            <>
                              <button className="action-btn btn-read" onClick={() => addBookToFirebase(book, 'read')} style={{ marginTop: '5px' }}>
                                + Add to Read
                              </button>
                              <button className="action-btn btn-suggest" style={{ backgroundColor: '#8e44ad', marginTop: '5px' }} onClick={() => addBookToFirebase(book, 'scheduled')}>
                                + Add to Scheduled
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </>
                  )}
                  {isAdmin(user) && activeTab !== 'search' && (
                    <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                      <button className="action-btn" style={{ backgroundColor: '#2980b9', color: 'white' }} onClick={() => editBook(book)}>
                        Edit
                      </button>
                      <button className="action-btn btn-remove" onClick={() => removeBook(book.key)}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <footer style={{ textAlign: 'center', padding: '20px', marginTop: '40px', borderTop: '1px solid #eee', color: '#666', fontSize: '0.9rem' }}>
        Any issues, questions or feedback? Please reach out to Sharon.
      </footer>
    </div>
  );
};

const App = () => {
  return (
    <HashRouter>
      <GlobalStyles />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/club/:clubId" element={<BookClub />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
