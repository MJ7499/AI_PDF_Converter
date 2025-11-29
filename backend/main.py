# backend/main.py - FINAL VERIFIED VERSION
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from auth_and_db import init_db, get_session, User, hash_password, verify_password, create_access_token
from fastapi.middleware.cors import CORSMiddleware
from crossword_logic import generate_crossword, generate_clues
import spacy
import fitz

app = FastAPI()

origins = ["http://localhost:3000"]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

nlp = spacy.load("en_core_web_sm")


# Initialize DB on startup
@app.on_event("startup")
def on_startup():
    init_db()


# --- Authentication endpoints ---
@app.post("/auth/register")
def register(payload: dict, session: Session = Depends(get_session)):
    email = payload.get("email")
    password = payload.get("password")
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password required")

    existing = session.exec(select(User).where(User.email == email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")

    user = User(email=email, password_hash=hash_password(password))
    session.add(user)
    session.commit()
    session.refresh(user)

    token = create_access_token(subject=user.email)
    return {"access_token": token, "token_type": "bearer", "user": {"email": user.email}}


@app.post("/auth/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), session: Session = Depends(get_session)):
    # OAuth2PasswordRequestForm uses 'username' and 'password' fields
    user = session.exec(select(User).where(User.email == form_data.username)).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect username or password")

    access_token = create_access_token(subject=user.email)
    return {"access_token": access_token, "token_type": "bearer"}

def extract_keywords_from_text(text: str) -> list:
    doc = nlp(text)
    keywords = set(token.lemma_.lower() for token in doc if token.pos_ in ["NOUN", "PROPN"] and not token.is_stop and not token.is_punct and len(token.lemma_) > 3)
    return sorted(list(keywords))

@app.post("/upload-pdf/")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="File must be a PDF")
    try:
        file_content = await file.read()
        pdf_document = fitz.open(stream=file_content, filetype="pdf")
        extracted_text = "\n".join(pdf_document.load_page(i).get_text() for i in range(pdf_document.page_count))
        pdf_document.close()
        
        keywords_list = extract_keywords_from_text(extracted_text)
        grid, placed_words = generate_crossword(keywords_list)
        word_strings_for_clues = [word_obj.word for word_obj in placed_words]
        clues = generate_clues(extracted_text, word_strings_for_clues)

        return {"grid": grid, "placed_words": [word.__dict__ for word in placed_words], "clues": clues}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing PDF: {str(e)}")

@app.get("/")
def read_root():
    return {"status": "Backend is running"}
