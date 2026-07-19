FROM python:3.11-slim

WORKDIR /app

# Create a virtual environment in the container
RUN python -m venv venv

# COPY requirements.txt .
# RUN /bin/bash -c "source venv/bin/activate && pip install -r requirements.txt"

COPY . .

EXPOSE 8000

# Source the virtual environment and run the application
CMD ["/bin/bash", "-c", "source venv/bin/activate && uvicorn main:app --host 0.0.0.0 --port 8000"]
