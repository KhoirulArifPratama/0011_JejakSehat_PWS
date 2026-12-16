module.exports = (sequelize, DataTypes) => {
  const ChatMessage = sequelize.define("ChatMessage", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    session_id: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM("user", "assistant"),
      allowNull: false
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    intent: {
      type: DataTypes.STRING(50),
      allowNull: true
    }
  }, {
    tableName: "chat_messages",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false
  });

  ChatMessage.associate = (models) => {
    ChatMessage.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "user",
      onDelete: "SET NULL"
    });
  };

  return ChatMessage;
};
