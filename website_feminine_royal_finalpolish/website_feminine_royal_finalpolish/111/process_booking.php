<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Database configuration
$host = $_ENV['PGHOST'] ?? 'localhost';
$port = $_ENV['PGPORT'] ?? '5432';
$dbname = $_ENV['PGDATABASE'] ?? 'royal_beauty_salon';
$username = $_ENV['PGUSER'] ?? 'postgres';
$password = $_ENV['PGPASSWORD'] ?? '';

$response = ['success' => false, 'message' => ''];

try {
    // Create PDO connection
    $dsn = "pgsql:host=$host;port=$port;dbname=$dbname";
    $pdo = new PDO($dsn, $username, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);

    // Validate required fields
    $required_fields = ['service', 'appointment_date', 'appointment_time', 'first_name', 'last_name', 'email', 'phone'];
    $missing_fields = [];

    foreach ($required_fields as $field) {
        if (!isset($_POST[$field]) || empty(trim($_POST[$field]))) {
            $missing_fields[] = $field;
        }
    }

    if (!empty($missing_fields)) {
        throw new Exception('Missing required fields: ' . implode(', ', $missing_fields));
    }

    // Sanitize and validate input
    $service = trim($_POST['service']);
    $appointment_date = trim($_POST['appointment_date']);
    $appointment_time = trim($_POST['appointment_time']);
    $first_name = trim($_POST['first_name']);
    $last_name = trim($_POST['last_name']);
    $email = filter_var(trim($_POST['email']), FILTER_VALIDATE_EMAIL);
    $phone = trim($_POST['phone']);
    $special_requests = trim($_POST['special_requests'] ?? '');

    // Validate email
    if (!$email) {
        throw new Exception('Invalid email address');
    }

    // Validate date (must be future date)
    $selected_date = new DateTime($appointment_date);
    $today = new DateTime();
    $today->setTime(0, 0, 0);
    
    if ($selected_date < $today) {
        throw new Exception('Appointment date must be in the future');
    }

    // Define service prices in KSH
    $service_prices = [
        'haircut' => 5500
    ];

    if (!array_key_exists($service, $service_prices)) {
        throw new Exception('Invalid service selected');
    }

    $total_price = $service_prices[$service];
    $deposit_amount = round($total_price * 0.5);

    // Check for existing booking conflicts
    $conflict_check = $pdo->prepare("
        SELECT id FROM bookings 
        WHERE appointment_date = ? AND appointment_time = ? AND status != 'cancelled'
    ");
    $conflict_check->execute([$appointment_date, $appointment_time]);
    
    if ($conflict_check->fetch()) {
        throw new Exception('This time slot is already booked. Please select a different time.');
    }

    // Insert booking into database
    $stmt = $pdo->prepare("
        INSERT INTO bookings (
            service, appointment_date, appointment_time, first_name, last_name, 
            email, phone, special_requests, total_price, deposit_amount, 
            status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', NOW())
    ");

    $stmt->execute([
        $service,
        $appointment_date,
        $appointment_time,
        $first_name,
        $last_name,
        $email,
        $phone,
        $special_requests,
        $total_price,
        $deposit_amount
    ]);

    $booking_id = $pdo->lastInsertId();

    // Send confirmation email (simplified for demo)
    $service_names = [
        'haircut' => 'Hair Cut & Styling',
        'coloring' => 'Hair Coloring',
        'blowout' => 'Blowouts & Styling',
        'treatment' => 'Hair Treatments'
    ];

    $service_name = $service_names[$service];
    $formatted_date = $selected_date->format('l, F j, Y');
    $formatted_time = date('g:i A', strtotime($appointment_time));

    // In a real application, you would send an actual email here
    // For demo purposes, we'll just log the email content
    error_log("Booking Confirmation Email for $email:\n" .
              "Booking ID: $booking_id\n" .
              "Service: $service_name\n" .
              "Date: $formatted_date\n" .
              "Time: $formatted_time\n" .
              "Total: KSh " . number_format($total_price) . "\n" .
              "Deposit: KSh " . number_format($deposit_amount));

    $response['success'] = true;
    $response['message'] = 'Booking confirmed successfully! Confirmation details have been sent to your email.';
    $response['booking_id'] = $booking_id;
    $response['data'] = [
        'service' => $service_name,
        'date' => $formatted_date,
        'time' => $formatted_time,
        'total' => $total_price,
        'deposit' => $deposit_amount
    ];

} catch (PDOException $e) {
    error_log("Database Error: " . $e->getMessage());
    $response['message'] = 'Database connection error. Please try again later.';
} catch (Exception $e) {
    error_log("Booking Error: " . $e->getMessage());
    $response['message'] = $e->getMessage();
}


// If mpesa_number provided, attempt STK push via Safaricom Daraja (requires environment vars):
$mpesa_number = trim($_POST['mpesa_number'] ?? '');

if ($mpesa_number) {
    // Expected env vars: MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL
    $consumer_key = getenv('MPESA_CONSUMER_KEY');
    $consumer_secret = getenv('MPESA_CONSUMER_SECRET');
    $shortcode = getenv('MPESA_SHORTCODE');
    $passkey = getenv('MPESA_PASSKEY');
    $callback_url = getenv('MPESA_CALLBACK_URL');

    if ($consumer_key && $consumer_secret && $shortcode && $passkey && $callback_url) {
        // Obtain access token
        $token_url = 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
        $credentials = base64_encode($consumer_key . ':' . $consumer_secret);
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $token_url);
        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Authorization: Basic ' . $credentials));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        $token_response = curl_exec($ch);
        curl_close($ch);
        $token_data = json_decode($token_response, true);
        $access_token = $token_data['access_token'] ?? null;

        if ($access_token) {
            $timestamp = date('YmdHis');
            $amount = $total_price;
            $business_short_code = $shortcode;
            $password = base64_encode($business_short_code . $passkey . $timestamp);
            $stk_url = 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest';

            $stk_payload = [
                'BusinessShortCode' => $business_short_code,
                'Password' => $password,
                'Timestamp' => $timestamp,
                'TransactionType' => 'CustomerPayBillOnline',
                'Amount' => $amount,
                'PartyA' => $mpesa_number,
                'PartyB' => $business_short_code,
                'PhoneNumber' => $mpesa_number,
                'CallBackURL' => $callback_url,
                'AccountReference' => 'RoyalSalonBooking'.$booking_id,
                'TransactionDesc' => 'Payment for booking #'.$booking_id
            ];

            $ch2 = curl_init();
            curl_setopt($ch2, CURLOPT_URL, $stk_url);
            curl_setopt($ch2, CURLOPT_HTTPHEADER, array('Content-Type: application/json', 'Authorization: Bearer ' . $access_token));
            curl_setopt($ch2, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch2, CURLOPT_POST, true);
            curl_setopt($ch2, CURLOPT_POSTFIELDS, json_encode($stk_payload));
            $stk_response = curl_exec($ch2);
            curl_close($ch2);

            $response['mpesa_response'] = json_decode($stk_response, true);
        } else {
            $response['mpesa_error'] = 'Unable to obtain access token for M-Pesa integration.';
        }
    } else {
        $response['mpesa_error'] = 'M-Pesa environment credentials are not set. Please configure MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL.';
    }
}


echo json_encode($response);
?>