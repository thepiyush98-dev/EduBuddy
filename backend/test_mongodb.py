from app.database.connection import users_collection

# Insert first user
user = {
    "name": "GENX Test User",
    "email": "test@genx.com",
    "role": "student"
}

result = users_collection.insert_one(user)

print("User inserted successfully!")
print("Inserted ID:", result.inserted_id)

# Retrieve user
saved_user = users_collection.find_one({
    "_id": result.inserted_id
})

print("\nRetrieved User:")
print(saved_user)