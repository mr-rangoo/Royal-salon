// Royal Beauty Salon - JavaScript Functionality

// Mobile Navigation Toggle
document.addEventListener('DOMContentLoaded', function() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            hamburger.classList.toggle('active');
        });

        // Close mobile menu when clicking on a link
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                hamburger.classList.remove('active');
            });
        });
    }

    // Smooth scrolling for anchor links
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                const offsetTop = targetSection.offsetTop - 70; // Account for fixed navbar
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });

    // Booking form functionality
    initializeBookingForm();
});

// Booking Form Functions
function initializeBookingForm() {
    const bookingForm = document.getElementById('booking-form');
    if (!bookingForm) return;

    const serviceOptions = document.querySelectorAll('input[name="service"]');
    const dateInput = document.getElementById('appointment-date');
    const timeInput = document.getElementById('appointment-time');
    
    // Set minimum date to today
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.setAttribute('min', today);
    }

    // Service selection handler
    serviceOptions.forEach(option => {
        option.addEventListener('change', updateBookingSummary);
    });

    // Date and time change handlers
    if (dateInput) {
        dateInput.addEventListener('change', updateBookingSummary);
    }
    if (timeInput) {
        timeInput.addEventListener('change', updateBookingSummary);
    }

    // Form submission handler
    bookingForm.addEventListener('submit', handleBookingSubmission);

    // Initial summary update
    updateBookingSummary();
}

function updateBookingSummary() {
    const selectedService = document.querySelector('input[name="service"]:checked');
    const selectedDate = document.getElementById('appointment-date');
    const selectedTime = document.getElementById('appointment-time');
    
    // Update service display
    const serviceDisplay = document.getElementById('selected-service');
    if (serviceDisplay) {
        if (selectedService) {
            const serviceCard = selectedService.nextElementSibling;
            const serviceName = serviceCard.querySelector('h4').textContent;
            serviceDisplay.textContent = serviceName;
        } else {
            serviceDisplay.textContent = 'Please select a service';
        }
    }

    // Update date display
    const dateDisplay = document.getElementById('selected-date');
    if (dateDisplay && selectedDate && selectedDate.value) {
        const date = new Date(selectedDate.value);
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        dateDisplay.textContent = date.toLocaleDateString('en-US', options);
    } else if (dateDisplay) {
        dateDisplay.textContent = 'Please select a date';
    }

    // Update time display
    const timeDisplay = document.getElementById('selected-time');
    if (timeDisplay && selectedTime && selectedTime.value) {
        const time = selectedTime.value;
        const timeFormatted = formatTime(time);
        timeDisplay.textContent = timeFormatted;
    } else if (timeDisplay) {
        timeDisplay.textContent = 'Please select a time';
    }

    // Update price display
    const totalPriceDisplay = document.getElementById('total-price');
    const depositDisplay = document.getElementById('deposit-amount');
    
    if (selectedService && totalPriceDisplay && depositDisplay) {
        const price = parseInt(selectedService.dataset.price);
        const deposit = Math.round(price * 0.5);
        
        totalPriceDisplay.textContent = `KSh ${price.toLocaleString()}`;
        depositDisplay.textContent = `KSh ${deposit.toLocaleString()}`;
    } else if (totalPriceDisplay && depositDisplay) {
        totalPriceDisplay.textContent = 'KSh 0';
        depositDisplay.textContent = 'KSh 0';
    }
}

function formatTime(time24) {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
}

function handleBookingSubmission(e) {
    e.preventDefault();
    
    // Basic form validation
    const form = e.target;
    const formData = new FormData(form);
    const requiredFields = ['service', 'appointment_date', 'appointment_time', 'first_name', 'last_name', 'email', 'phone'];
    
    let isValid = true;
    const errors = [];

    requiredFields.forEach(field => {
        if (!formData.get(field)) {
            isValid = false;
            errors.push(`${field.replace('_', ' ')} is required`);
        }
    });

    // Email validation
    const email = formData.get('email');
    if (email && !validateEmail(email)) {
        isValid = false;
        errors.push('Please enter a valid email address');
    }

    // Phone validation
    const phone = formData.get('phone');
    if (phone && !validatePhone(phone)) {
        isValid = false;
        errors.push('Please enter a valid phone number');
    }

    // Date validation (must be future date)
    const appointmentDate = formData.get('appointment_date');
    if (appointmentDate) {
        const selectedDate = new Date(appointmentDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (selectedDate < today) {
            isValid = false;
            errors.push('Please select a future date');
        }
    }

    if (!isValid) {
        showMessage('Please correct the following errors:\n' + errors.join('\n'), 'error');
        return;
    }

    // Show loading state
    const submitBtn = form.querySelector('.submit-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    submitBtn.disabled = true;

    // Submit form via fetch
    fetch('process_booking.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage('Booking confirmed! We\'ll send you a confirmation email shortly.', 'success');
            form.reset();
            updateBookingSummary();
        } else {
            showMessage('Error: ' + (data.message || 'Something went wrong. Please try again.'), 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showMessage('Network error. Please check your connection and try again.', 'error');
    })
    .finally(() => {
        // Reset button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    const cleanPhone = phone.replace(/[\s\-\(\)\.]/g, '');
    return phoneRegex.test(cleanPhone) && cleanPhone.length >= 10;
}

function showMessage(message, type = 'info') {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message-popup');
    existingMessages.forEach(msg => msg.remove());

    // Create message element
    const messageEl = document.createElement('div');
    messageEl.className = `message-popup ${type}`;
    messageEl.innerHTML = `
        <div class="message-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
            <button class="message-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    // Add styles for message popup
    if (!document.getElementById('message-styles')) {
        const styles = document.createElement('style');
        styles.id = 'message-styles';
        styles.textContent = `
            .message-popup {
                position: fixed;
                top: 100px;
                right: 20px;
                z-index: 10000;
                max-width: 400px;
                border-radius: 8px;
                box-shadow: 0 5px 20px rgba(0,0,0,0.2);
                animation: slideIn 0.3s ease-out;
            }
            .message-popup.success {
                background: #d4edda;
                border: 1px solid #c3e6cb;
                color: #155724;
            }
            .message-popup.error {
                background: #f8d7da;
                border: 1px solid #f5c6cb;
                color: #721c24;
            }
            .message-popup.info {
                background: #d1ecf1;
                border: 1px solid #bee5eb;
                color: #0c5460;
            }
            .message-content {
                padding: 15px;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .message-close {
                background: none;
                border: none;
                cursor: pointer;
                margin-left: auto;
                opacity: 0.7;
            }
            .message-close:hover {
                opacity: 1;
            }
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(styles);
    }

    document.body.appendChild(messageEl);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (messageEl && messageEl.parentElement) {
            messageEl.remove();
        }
    }, 5000);
}

// Gallery lightbox functionality
function initializeGallery() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach(item => {
        item.addEventListener('click', function() {
            // In a real implementation, this would open a lightbox
            // For now, we'll just show a placeholder message
            showMessage('Gallery image viewer would open here', 'info');
        });
    });
}

// Initialize gallery when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeGallery);

// Navbar scroll effect
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(255, 255, 255, 0.95)';
            navbar.style.backdropFilter = 'blur(10px)';
        } else {
            navbar.style.background = '#ffffff';
            navbar.style.backdropFilter = 'none';
        }
    }
});

// Form field animations
document.addEventListener('DOMContentLoaded', function() {
    const formInputs = document.querySelectorAll('input, select, textarea');
    
    formInputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            if (!this.value) {
                this.parentElement.classList.remove('focused');
            }
        });
    });
});