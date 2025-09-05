// ------------------- Signup -------------------
router.post("/signup", upload.single("image"), async (req, res) => {
  try {
    console.log("Body received:", req.body);     
    console.log("File received:", req.file);    
    const { name, email, password, confirmPassword } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const existingUser = await User.findOne({ email });
    console.log("Existing user check:", existingUser);
    if (existingUser) return res.status(400).json({ message: "Email already registered" });

    console.log("Hashing password...");
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log("Creating new user...");
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      image: req.file?.filename || null
    });

    console.log("User created successfully:", newUser);

    const token = jwt.sign(
      { id: newUser._id, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: "100y" }
    );

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        image: newUser.image
      },
      token
    });

  } catch (err) {
    console.error("Signup Error Details:", err);  
    res.status(500).json({ message: "Internal server error" });
  }
});
