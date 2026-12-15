module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define("User", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nama: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM("PASIEN", "ADMIN"),
      allowNull: false,
      defaultValue: "PASIEN"
    }
  }, {
    tableName: "users",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false
  });

  User.associate = (models) => {
    User.hasMany(models.RefreshToken, {
      foreignKey: "user_id",
      as: "refreshTokens",
      onDelete: "CASCADE"
    });
    User.hasMany(models.AnggotaKeluarga, {
      foreignKey: "user_id",
      as: "anggota",
      onDelete: "CASCADE"
    });
    User.hasMany(models.ChatMessage, {
      foreignKey: "user_id",
      as: "chatMessages",
      onDelete: "SET NULL"
    });
  };

  return User;
};
