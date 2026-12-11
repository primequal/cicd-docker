const express=require("express");
const mongoose=require("mongoose");
const cors=require("cors");

const app=express();
app.use(cors());
app.use(express.json());

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://thientaixauxa123_db_user:VRZdILTwXXSzvr1J@ac-gmqj1yf-shard-00-00.ibtbumz.mongodb.net:27017,ac-gmqj1yf-shard-00-01.ibtbumz.mongodb.net:27017,ac-gmqj1yf-shard-00-02.ibtbumz.mongodb.net:27017/?ssl=true&replicaSet=atlas-4emkvs-shard-0&authSource=admin";

mongoose
	.connect(MONGODB_URI)
	//.connect("mongodb+srv://20235366:20235366@cluster.mongodb.net/it4409")
	.then(()=>{
		console.log("connected to MongoDB.");
	})
	.catch((err)=>{
		console.error("MongoDB error: ", err);
	});

const UserSchema = new mongoose.Schema({
	name: {
		type: String,
		required: [true, "name cant be empty."],
		minLength: [2, "name has to have >= 2 chars."],
		trim: true
	},
	age: {
		type: Number,
		required: [true, "age cant be empty."],
		min: [0, "age has to be >= 0."],
		validate: {
			validator: Number.isInteger,
			message: "age has to be an integer."
		} 
	},
	email: {
		type: String,
		required: [true, "email cant be empty."],
		match: [/^\S+@\S+\.\S+$/, "invalid email."],
		trim: true,
		unique: true, lowercase: true
	},
	address: {
		type: String,
		trim: true
	}
});
const User=mongoose.model("User", UserSchema);

app.get("/", (req, res) => {
	res.status(200).json({ message: "Backend API is running!", endpoints: ["/api/users"] });
});

app.get("/api/users", async(req, res)=>{
  try{
		const page=Math.max(1, parseInt(req.query.page)||1);
		const limit=Math.min(100, parseInt(req.query.limit)||5);
		const search=req.query.search ? req.query.search.trim():"";
		
		const filter=search ? {
			$or: [
				{name: {$regex: search, $options: "i"}},
				{email: {$regex: search, $options: "i"}},
				{address: {$regex: search, $options: "i"}}
			]
		}:{};

		const [users, total] = await Promise.all([
			User.find(filter).skip((page-1)*limit).limit(limit),
			User.countDocuments(filter)
		]);
		const totalPages=Math.ceil(total/limit);

		res.status(200).json({
			page,
			limit,
			total,
			totalPages,
			data: users
		});
	}catch(err){
		res.status(500).json({messages: "server error.", error:err.message});
	};
});

app.post("/api/users", async (req, res)=>{
	try{
		const {name, age, email, address}=req.body;
		const newUser = await User.create({name, age, email, address});
		res.status(201).json({
			message: "create user successfully.",
			data: newUser
		});
	}catch(err){
		if (err.code===11000) return res.status(400).json({error: "email is duplicated."});
		else res.status(400).json({error: err.message});
	}
});

app.put("/api/users/:id", async (req, res)=>{
	try{
		const {id}=req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({error: "invalid ID."});
		const {name, age, email, address}=req.body;
		const updatedUser0={};
		if (name!==undefined) updatedUser0.name=name;
		if (age!==undefined) updatedUser0.age=age;
		if (email!=undefined) updatedUser0.email=email;
		if (address!=undefined) updatedUser0.address=address;
		const updatedUser = await User.findByIdAndUpdate(
			id,
			updatedUser0,
			{new: true, runValidators: true}
		);
		if (!updatedUser) return res.status(404).json({error: "dont find user."});
		else return res.json({
			message: "update user successfully.",
			data: updatedUser
		});
	}catch(err){
		if (err.code===11000) return res.status(400).json({error: "email is duplicated."});
		else return res.status(400).json({error: err.message});
	}
});

app.delete("/api/users/:id", async (req, res)=>{
	try{
		const {id}=req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({error: "invalid ID."});
		const deletedUser = await User.findByIdAndDelete(id);
		if (!deletedUser) return res.status(404).json({error: "dont find user."});
		else return res.json({message: "delete user successfully."});
	}catch(err){
		res.status(400).json({error: err.message});
	}
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, ()=>{
	console.log(`server running on port ${PORT}`);
});