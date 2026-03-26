import os
import time
import json
import logging
import traceback
from redis import Redis
from pymongo import MongoClient
from bson.objectid import ObjectId

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# BullMQ uses its own Redis list/hash structures, but we can consume directly if we know the protocol,
# or for simplicity, since BullMQ is complex to consume from Python without a dedicated library,
# we might need to adjust. Actually, python doesn't have an officially supported BullMQ client.
# It is better to just use standard Redis lists (LPUSH / BRPOP) for queues instead of BullMQ on the backend, 
# or use a simple redis queue in node.js and consume it here.
# Let's adjust backend to use simple lpush/brpop over raw redis instead of BullMQ to make this easier.
# Wait, I didn't change the backend code for that yet, I'll need to do it after if BullMQ is overkill.
# Wait, there's `bullmq` python package! It exists (`bullmq` PIP package). But it's simpler to just write to MongoDB.
# Actually, I'll use standard simple Redis. Let me rewrite the backend tasks.js later to use simple Redis LPUSH, or just use the `bullmq` package in Python.
# Actually, `redis` python package is enough if we use standard queue.

# Instead of BullMQ, I will use a simple Redis queue in Node and Python.
# I'll update the Node.js backend next to just use Redis LPUSH "ai_tasks".

REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/ai_tasks")

redis_client = Redis(host=REDIS_HOST, port=REDIS_PORT, db=0)
mongo_client = MongoClient(MONGO_URI)
db = mongo_client.get_default_database()
tasks_collection = db["tasks"]

def process_task(task_doc):
    try:
        input_text = task_doc.get("input_text", "")
        operation = task_doc.get("operation", "")
        
        result = None
        logs = ["Task started"]
        
        if operation == "uppercase":
            result = input_text.upper()
        elif operation == "lowercase":
            result = input_text.lower()
        elif operation == "reverse string":
            result = input_text[::-1]
        elif operation == "word count":
            result = {"count": len(input_text.split())}
        else:
            raise ValueError(f"Unknown operation: {operation}")
            
        logs.append(f"Successfully applied operation: {operation}")
        return result, logs, "success"
    except Exception as e:
        logger.error(f"Error processing task: {str(e)}")
        return None, [f"Error: {str(e)}", traceback.format_exc()], "failed"

def main():
    logger.info("Starting Python worker...")
    while True:
        try:
            # simple BRPOP
            message = redis_client.brpop("ai_tasks_queue", timeout=5)
            if message:
                _, task_data_json = message
                task_data = json.loads(task_data_json)
                task_id = task_data.get("task_id")
                
                logger.info(f"Picked up task {task_id}")
                
                # Update status to running
                tasks_collection.update_one(
                    {"_id": ObjectId(task_id)},
                    {"$set": {"status": "running", "logs": ["Task picked up by worker"]}}
                )
                
                # Process
                result, logs, final_status = process_task(task_data)
                
                # Update final status
                tasks_collection.update_one(
                    {"_id": ObjectId(task_id)},
                    {"$set": {"status": final_status, "result": result, "logs": logs}}
                )
                logger.info(f"Task {task_id} finished with status {final_status}")
                
        except Exception as e:
            logger.error(f"Worker loop error: {str(e)}")
            time.sleep(2)

if __name__ == "__main__":
    main()
