const MAX_ACCURACY = 50;
const TIMEOUT = 5000;

let pendingLocation = null;

export function getCurrentLocation() {

    if (pendingLocation) {
        return pendingLocation;
    }

    pendingLocation = new Promise((resolve, reject) => {

        if (!window.isSecureContext) {
            reject(new Error(
                'Location requires HTTPS or localhost.'
            ));
            return;
        }

        if (!navigator.geolocation) {
            reject(new Error(
                'Geolocation is not supported.'
            ));
            return;
        }

        let bestLocation = null;
        let watchId = null;
        let timer = null;
        let finished = false;
        let lastError = null;

        function finish(location, error) {

            if (finished) return;

            finished = true;

            clearTimeout(timer);

            if (watchId !== null) {
                navigator.geolocation.clearWatch(watchId);
            }

            if (error) {
                reject(error);
            } else {
                resolve(location);
            }
        }

        function handlePosition(position) {

            if (finished) return;

            const location = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy
            };

            if (
                !Number.isFinite(location.latitude) ||
                !Number.isFinite(location.longitude) ||
                !Number.isFinite(location.accuracy) ||
                location.latitude < -90 ||
                location.latitude > 90 ||
                location.longitude < -180 ||
                location.longitude > 180 ||
                location.accuracy < 0
            ) {
                return;
            }

            if (
                !bestLocation ||
                location.accuracy < bestLocation.accuracy
            ) {
                bestLocation = location;
            }

            if (location.accuracy <= MAX_ACCURACY) {
                finish(location, null);
            }
        }

        function handleError(error) {

            if (finished) return;

            lastError = error;

            if (error.code === 1) {
                finish(null, new Error(
                    'Location permission denied. Please allow location access.'
                ));
            }
        }

        timer = setTimeout(() => {

            if (bestLocation) {

                finish(null, new Error(
                    `Location accuracy: ${
                        Math.round(bestLocation.accuracy)
                    }m. Required: ${MAX_ACCURACY}m or better. Try a GPS-enabled device.`
                ));

            } else if (lastError?.code === 2) {

                finish(null, new Error(
                    'Location unavailable. Enable device location and Wi-Fi, then try again.'
                ));

            } else {

                finish(null, new Error(
                    'Unable to get location within 5 seconds. Please try again.'
                ));
            }

        }, TIMEOUT);

        try {

            watchId = navigator.geolocation.watchPosition(
                handlePosition,
                handleError,
                {
                    enableHighAccuracy: true,
                    timeout: TIMEOUT,
                    maximumAge: 0
                }
            );

            if (finished && watchId !== null) {
                navigator.geolocation.clearWatch(watchId);
            }

        } catch (error) {

            finish(null, new Error(
                error.message || 'Unable to access location.'
            ));
        }

    }).finally(() => {
        pendingLocation = null;
    });

    return pendingLocation;
}