# GeoAttend — Complete Frontend (14 screens + revised Create Session layout)

React + Vite frontend for the GeoAttend QR-based university attendance project.
All supplied screen references are implemented as connected components in one project.
The shared sidebar and login use the supplied Eastern University campus photograph.

## VS Code-এ চালানোর নিয়ম (Windows)

1. Node.js 22 বা নতুন supported LTS এবং VS Code ইনস্টল করুন।
2. ZIP-টি Extract করুন। আগের project overwrite না করে নতুন folder-এ extract করুন।
3. VS Code-এর File > Open Folder থেকে extracted `GeoAttend-Frontend` folder খুলুন।
4. নিশ্চিত করুন Explorer-এ package.json এবং src দেখা যাচ্ছে।
5. Terminal > New Terminal খুলে চালান:

```powershell
npm ci
npm run dev
```

Terminal-এর Local URL browser-এ খুলুন (সাধারণত http://localhost:5173/)।
ভুল folder-এ npm চালালে package.json ENOENT error হবে। `Get-ChildItem` দিয়ে folder যাচাই করুন।

## Backend ছাড়াই সব ডিজাইন দেখা

Development server চালু থাকতে নিচের URLs খুলুন। Preview routes only exist in development mode; they are not authenticated real accounts.

| Screen | URL after http://localhost:5173 |
|---|---|
| 01 Teacher login | / (Teacher নির্বাচন করুন) |
| 02 Student login | / (Student নির্বাচন করুন) |
| 03 Teacher Dashboard | /preview/teacher/dashboard |
| 04 Create New Session | /preview/teacher/sessions/new |
| 05 Active Session QR | /preview/teacher/sessions/demo-active/qr |
| 06 My Sessions | /preview/teacher/sessions |
| 07 Session Attendance | /preview/teacher/attendance?session=demo-active |
| 08 Student Dashboard | /preview/student/dashboard |
| 09 Active Sessions | /preview/student/sessions |
| 10 Session Details | /preview/student/sessions/demo-active |
| 11 Scan QR Code | /preview/student/sessions/demo-active/scan |
| 12 Attendance Success | From scanner, choose Try Demo Scan |
| 13 My Attendance | /preview/student/attendance |
| 14 Attendance Already Marked | Repeat Try Demo Scan for the same session without reloading |

Success and Duplicate screens require a scan result; navigating directly to a result URL without the result redirects to session details. Preview data lives in memory and resets on refresh.
Teacher and student previews are independent sample snapshots. The student's demo scan changes their history, not the teacher's sample counts. Real QR validation and synchronization require backend APIs.

## Backend সংযোগ

This is a frontend deliverable, not a backend replacement. Login and attendance adapters are built, but the actual backend repository/API contract was not available for end-to-end verification in this workspace.

In the frontend folder, copy the example environment config:

```powershell
Copy-Item .env.example .env
```

Set VITE_API_URL to the real backend origin. Enable the relevant commented paths using your actual server's routes. Restart Vite after editing .env.

| Environment variable | Method | Expected contract (confirm against backend) |
|---|---|---|
| VITE_LOGIN_PATH | POST | body email, password, role; response token and user with name/id/role |
| VITE_SESSION_CREATE_PATH | POST | body session_name; response id, qr_token, optional session_name and started_at |
| VITE_SESSION_LIST_PATH | GET | array or sessions array, id, session_name, status, started_at, present_count, qr_token for active sessions |
| VITE_SESSION_ATTENDANCE_PATH | GET | path with :sessionId; array or attendance array, student_id, student_name, marked_at |
| VITE_STUDENT_ACTIVE_SESSIONS_PATH | GET | array or sessions array, id, session_name, teacher_name, started_at, status |
| VITE_STUDENT_ATTENDANCE_PATH | GET | array or attendance array, session_id, session_name, teacher_name, marked_at |
| VITE_ATTENDANCE_MARK_PATH | POST | body session_id, qr_token; confirmed response marked_at; explicit duplicate code |

The exact JSON mapping is in src/services/. All authenticated requests send the bearer token. If backend contracts differ, adapt these files. The backend must enforce authorization, QR validation and a unique attendance record for each student/session. The frontend does not replace these checks. Duplicate codes supported by the proposed adapter: DUPLICATE_ATTENDANCE, ATTENDANCE_ALREADY_MARKED, ALREADY_MARKED. If no original check-in timestamp is returned and no known record exists, the duplicate screen says it is unavailable.
Session/login state stays in memory. Refreshing real authenticated routes requires logging in again.
Do not put database passwords, signing keys or other secrets in VITE_ variables. They are public frontend build configuration.
Enable CORS on the backend for the frontend's actual origin.

## QR camera and scope

- Start Camera requests permission explicitly and scans QR codes via html5-qrcode.
- Use localhost or HTTPS. An ordinary HTTP network URL on a phone may block camera permission.
- The classroom illustration behind the idle scanner is not a live feed.
- A successful real result needs a backend-confirmed timestamp. No fictional authentication is enabled.
- Initials are used instead of profile photos. Notification bells are omitted because a notifications feature is outside the project's scope. Attendance history shows confirmed present records, not inferred absences or percentages.
- Phone camera, live browser interactions and the actual backend have not been tested here. Browser appearance may vary by viewport and font.

## Tests and build

```powershell
npm test
npm run build
```

The smoke tests check route rendering, confirmation components, pagination, demo duplicate behavior, original timestamp retention and summary counts. Production build and smoke tests were verified. This does not substitute for live browser and real backend integration testing.
Production build output goes to dist/. Preview routes are disabled in production.

## Main structure

- src/pages/ — Login, teacher overview, My Sessions, Active Session, Present Students, student overview, Active Sessions, Session Details, QR Scanner, Success, History, Duplicate
- src/components/ — shared dashboard and focused mobile layouts, session creation dialog
- src/services/ — configurable backend adapters
- src/data/ — development-only sample data
- src/assets/ — the campus photo and generated instructional illustrations
- src/utils/ — attendance history logic
- tests/ — automated smoke tests
- .env.example — backend endpoint configuration template

## Update — Step 15 (Create New Session redesign)
The existing modal at /preview/teacher/sessions/new was updated to the wider desktop layout, with Date and Start Time side by side and a stacked layout on smaller screens. The selected teacher and current device date are read-only. The date is not a scheduling picker because the live-session API only accepts the session name and creates a session immediately. The actual start timestamp and QR token come from the backend response (preview uses current time and a demo token). Cancel and close return to the underlying dashboard/list. This update does not add a separate duplicate screen.
