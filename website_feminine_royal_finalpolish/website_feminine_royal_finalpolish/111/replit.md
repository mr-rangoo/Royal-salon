# Royal Beauty Salon

## Overview

This is a professional hair salon website that provides information about services and allows customers to book appointments online. The website features a modern, elegant design with a focus on luxury beauty services. It includes service listings, gallery sections, contact information, and an integrated booking system with payment processing capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Static HTML/CSS/JavaScript**: Traditional multi-page website structure with separate HTML files for different sections
- **Responsive Design**: Mobile-first approach using CSS media queries and flexible layouts
- **Component-Based Styling**: CSS custom properties (variables) for consistent theming and easy maintenance
- **Font Integration**: External Google Fonts (Playfair Display for headings, Lato for body text) and Font Awesome icons

### User Interface Design
- **Navigation System**: Fixed header with responsive hamburger menu for mobile devices
- **Single Page Application Feel**: Smooth scrolling navigation between sections on the main page
- **Form-Based Booking**: Dedicated booking page with service selection, date/time picking, and customer information capture
- **Visual Hierarchy**: Gold and white color scheme with elegant typography to convey luxury branding

### Client-Side Functionality
- **Interactive Navigation**: Mobile-responsive menu with JavaScript toggle functionality
- **Booking Form Management**: Form validation and dynamic price calculation based on service selection
- **Smooth Scrolling**: Enhanced user experience with animated navigation between page sections

### Payment Processing Integration
- **Stripe Integration**: Modern payment processing system with both client-side (@stripe/stripe-js, @stripe/react-stripe-js) and server-side (stripe) capabilities
- **Secure Transactions**: Industry-standard payment handling for appointment bookings

### File Structure
- **Separation of Concerns**: HTML structure, CSS styling, and JavaScript functionality are properly separated
- **Modular Design**: Each page serves a specific purpose (index.html for main content, booking.html for appointments)
- **Asset Organization**: External CDN resources for fonts and icons, local files for custom functionality

## External Dependencies

### Payment Services
- **Stripe**: Complete payment processing solution for handling appointment booking transactions
  - Client-side JavaScript SDK for secure payment forms
  - React components for enhanced payment UI (future React integration ready)
  - Server-side API for payment processing

### Content Delivery Networks
- **Font Awesome 6.0.0**: Icon library for UI elements and visual enhancement
- **Google Fonts**: Typography system using Playfair Display and Lato font families

### Backend Processing
- **PHP Integration**: Form submission handling via process_booking.php for server-side appointment processing
- **Form Processing**: Standard HTTP POST method for booking form submissions

### Browser APIs
- **DOM Manipulation**: Modern JavaScript for interactive elements and form handling
- **Smooth Scrolling API**: Enhanced navigation experience between page sections