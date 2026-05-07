/**
 * Common JavaScript functions used across all pages
 */

// Update copyright year
window.onload = function() {
	let currentYear = new Date().getFullYear();
	const yearElement = document.getElementById("currentYear");
	if (yearElement) {
		yearElement.innerHTML = currentYear;
	}
};

// Sticky header on scroll
$(window).scroll(function() {
	if ($(this).scrollTop() > 1){  
		$('header').addClass("sticky");
	}
	else{
		$('header').removeClass("sticky");
	}
});

// Modal focus handler - focus first input when modal is shown
$(document).ready(function() {
	$('#reachUs').on('shown.bs.modal', function () {
		setTimeout(function() {
			$('#reachUs').find('input.form-control').first().focus();
		}, 0);
		// Reset form when modal is opened
		$('#reachUsForm')[0].reset();
		$('#form-message').addClass('d-none').removeClass('alert-success alert-danger');
		$('#recaptcha-error').addClass('d-none');
		// Reset reCAPTCHA if it exists and is rendered
		var recaptchaWidget = $('#reachUsForm').find('.g-recaptcha');
		if (recaptchaWidget.length > 0 && typeof grecaptcha !== 'undefined' && typeof grecaptcha.reset === 'function') {
			try {
				// Wait a bit for reCAPTCHA to be ready
				setTimeout(function() {
					try {
						var widgetId = recaptchaWidget.data('widget-id');
						if (widgetId === undefined || widgetId === null) {
							// Try to get widget ID from the iframe
							var iframe = recaptchaWidget.find('iframe');
							if (iframe.length > 0) {
								var widgetIdMatch = iframe.attr('name');
								if (widgetIdMatch) {
									widgetId = parseInt(widgetIdMatch.replace('undefined-', ''));
								}
							}
						}
						if (widgetId !== undefined && !isNaN(widgetId)) {
							grecaptcha.reset(widgetId);
						} else {
							// Try resetting without widget ID (works if only one widget)
							grecaptcha.reset();
						}
					} catch (e) {
						// Silently fail if reCAPTCHA is not ready
					}
				}, 100);
			} catch (e) {
				// Silently fail if reCAPTCHA is not ready
			}
		}
		// Set form start time for security validation
		$('#form_start_time').val(Math.floor(Date.now() / 1000));
	});

	// Handle Reach Us form submission via AJAX
	$('#reachUsForm').on('submit', function(e) {
		e.preventDefault(); // Prevent default form submission
		
		const $form = $(this);
		const $submitBtn = $('#submitBtn');
		const $messageDiv = $('#form-message');
		const $recaptchaError = $('#recaptcha-error');
		const originalBtnText = $submitBtn.text();
		
		// Validate reCAPTCHA (optional for now)
		// Only check if grecaptcha is available and widget is rendered
		var recaptchaWidget = $form.find('.g-recaptcha');
		if (recaptchaWidget.length > 0 && typeof grecaptcha !== 'undefined' && typeof grecaptcha.getResponse === 'function') {
			try {
				// Try to get widget ID
				var widgetId = recaptchaWidget.data('widget-id');
				if (widgetId === undefined || widgetId === null) {
					// Try to get from iframe
					var iframe = recaptchaWidget.find('iframe');
					if (iframe.length > 0) {
						var widgetIdMatch = iframe.attr('name');
						if (widgetIdMatch) {
							widgetId = parseInt(widgetIdMatch.replace('undefined-', ''));
						}
					}
				}
				
				// CAPTCHA is optional, so we don't block submission
				$recaptchaError.addClass('d-none');
			} catch (e) {
				// If CAPTCHA widget is not rendered, continue anyway
			}
		} else {
			$recaptchaError.addClass('d-none');
		}
		
		// Disable submit button and show loading state
		$submitBtn.prop('disabled', true).text('Sending...');
		$messageDiv.addClass('d-none').removeClass('alert-success alert-danger');
		
		// Get form data
		const formData = $form.serialize();
		
		// Submit via AJAX
		$.ajax({
			url: 'process-contact.php',
			type: 'POST',
			data: formData,
			dataType: 'json',
			success: function(response) {
				if (response.success) {
					// Show success message
					$messageDiv.removeClass('d-none alert-danger')
						.addClass('alert-success')
						.text(response.message);
					
					// Reset form
					$form[0].reset();
					
					// Reset reCAPTCHA if it exists and is rendered
					var recaptchaWidget = $form.find('.g-recaptcha');
					if (recaptchaWidget.length > 0 && typeof grecaptcha !== 'undefined' && typeof grecaptcha.reset === 'function') {
						try {
							setTimeout(function() {
								try {
									var widgetId = recaptchaWidget.data('widget-id');
									if (widgetId === undefined || widgetId === null) {
										var iframe = recaptchaWidget.find('iframe');
										if (iframe.length > 0) {
											var widgetIdMatch = iframe.attr('name');
											if (widgetIdMatch) {
												widgetId = parseInt(widgetIdMatch.replace('undefined-', ''));
											}
										}
									}
									if (widgetId !== undefined && !isNaN(widgetId)) {
										grecaptcha.reset(widgetId);
									} else {
										// Try resetting without widget ID
										grecaptcha.reset();
									}
								} catch (e) {
									// Silently fail if reCAPTCHA is not ready
								}
							}, 100);
						} catch (e) {
							// Silently fail if reCAPTCHA is not ready
						}
					}
					
					// Close modal after 2 seconds
					setTimeout(function() {
						$('#reachUs').modal('hide');
					}, 2000);
				} else {
					// Show error message
					$messageDiv.removeClass('d-none alert-success')
						.addClass('alert-danger')
						.text(response.message || 'An error occurred. Please try again.');
				}
			},
			error: function(xhr, status, error) {
				// Show error message with more details
				let errorMessage = 'Network error. Please check your connection and try again.';
				
				// Try to parse error response if available
				if (xhr.responseText) {
					try {
						const errorResponse = JSON.parse(xhr.responseText);
						if (errorResponse.message) {
							errorMessage = errorResponse.message;
						}
					} catch (e) {
						// If not JSON, show the raw response for debugging
						console.error('Server response:', xhr.responseText);
						if (xhr.status === 403) {
							errorMessage = 'Security validation failed. Please refresh the page and try again.';
						} else if (xhr.status === 500) {
							errorMessage = 'Server error. Please try again later.';
						}
					}
				}
				
				$messageDiv.removeClass('d-none alert-success')
					.addClass('alert-danger')
					.text(errorMessage);
			},
			complete: function() {
				// Re-enable submit button
				$submitBtn.prop('disabled', false).text(originalBtnText);
			}
		});
	});
});

